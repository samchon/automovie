import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMoviePlaneFrame,
} from "@automovie/interface";
import type {
  AutoMovieRecoveryBudgetCallback,
  IAutoMovieMeshPlaneContour,
  IAutoMovieRecoveryMeshIncidencePreparation,
  IAutoMovieRecoverySavedSection,
  IAutoMovieRecoverySavedSectionCutsBinding,
  IAutoMovieRecoveryScalarIndex,
  IAutoMovieRecoverySourceLineage,
} from "../contracts";

import { moveRecoveryPlaneFrame } from "../mesh-measurement/moveRecoveryPlaneFrame";
import { settleRecoveryHeights } from "../mesh-measurement/settleRecoveryHeights";
import { prepareCutExact } from "../mesh-observations/prepareCutExact";
import { createRecoveryScalarIndex } from "../scalar-intervals/createRecoveryScalarIndex";
import { bindRecoverySavedSectionCuts } from "./bindRecoverySavedSectionCuts";

/**
 * Prepare to cut the source again at saved sections.
 *
 * A saved section may lie in a height where the shape changes, seen from below
 * or from above, or run through vertices. The faces saved with each curve tell
 * which it is: the source is cut in the plane itself and just beside it, and the
 * cut whose curves have those faces is taken, in the saved order. A section that
 * no cut matches is refused with the difference in the plane itself.
 * Only a successful binding publishes contours. Failed cuts stay private
 * so the caller cannot change the geometry retained for an immediate retry.
 *
 * @param prepared The source mesh with its incidence.
 * @param heights One height per vertex.
 * @param frame The sweep frame at height zero.
 * @param ordered Whether the curves keep their source segments in order.
 * @param baseIndex Index of these faces and heights when also querying slabs.
 */
export function prepareRecoverySavedCuts(
  prepared: IAutoMovieRecoveryMeshIncidencePreparation.IResult,
  heights: readonly number[],
  frame: IAutoMoviePlaneFrame,
  ordered: boolean = false,
  baseIndex?: IAutoMovieRecoveryScalarIndex.ICreateResult,
): (
  saved: IAutoMovieRecoverySavedSection,
  checkpoint: AutoMovieRecoveryBudgetCallback.Checkpoint,
) => { bound: IAutoMovieRecoverySavedSectionCutsBinding.IResult; contours: IAutoMovieMeshPlaneContour[] } {
  const inPlane: Cutter = prepare(heights, baseIndex);
  let beside: Cutter | undefined;
  let settled: readonly number[] | undefined;
  // Retain only the last failed plane and its two sides for an immediate retry.
  let retry: IRetry | undefined;
  function prepare(
    chart: readonly number[],
    index: IAutoMovieRecoveryScalarIndex.ICreateResult =
      createRecoveryScalarIndex(prepared.mesh.triangles, chart),
  ): Cutter {
    const cut: ReturnType<typeof prepareCutExact> = prepareCutExact(
      prepared.mesh,
      chart,
      true,
      ordered,
    );
    return (level: number): IAutoMovieMeshPlaneContour[] =>
      cut(moveRecoveryPlaneFrame(frame, level), level, index.cut(level));
  }
  return (
    saved: IAutoMovieRecoverySavedSection,
    checkpoint: AutoMovieRecoveryBudgetCallback.Checkpoint,
  ): { bound: IAutoMovieRecoverySavedSectionCutsBinding.IResult; contours: IAutoMovieMeshPlaneContour[] } => {
    const level: number = saved.coordinateMm;
    const previous: IRetry | undefined = retry && Object.is(retry.level, level) ? retry : undefined;
    retry = undefined;
    const contours: IAutoMovieMeshPlaneContour[] = previous?.contours ?? inPlane(level);
    const bound: IAutoMovieRecoverySavedSectionCutsBinding.IResult =
      bindRecoverySavedSectionCuts({ saved, contours, prepared, checkpoint });
    if (bound.success || bound.errors.some(({ kind }): boolean => kind === "cancelled"))
      return { bound, contours: bound.success ? contours : [] };
    const sides: (IAutoMovieMeshPlaneContour[] | undefined)[] = previous?.sides ?? [];
    const below: number = AutoMovieGeometryMath.adjacentFloat64(level, false);
    const above: number = AutoMovieGeometryMath.adjacentFloat64(level, true);
    for (const [side, target] of [level, below, above].entries()) {
      const chart: readonly number[] = side === 0 ? heights :
        (settled ??= settleRecoveryHeights(heights, prepared.mesh.vertices));
      // An edge strictly crossing both neighbours stays in the cut on both
      // sides. A tangent or a coplanar boundary gives no such guarantee.
      if (side === 1 && saved.sourceLineage.length === 0 &&
        contours.some(({ pts }): boolean => pts.length > 1 && pts.some(({ a, b }): boolean =>
          Math.min(chart[a]!, chart[b]!) < below && Math.max(chart[a]!, chart[b]!) > above)))
        break;
      const raw: IAutoMovieMeshPlaneContour[] = side === 0 ? contours :
        (sides[side - 1] ??= (beside ??= prepare(chart))(target));
      const found: IAutoMovieMeshPlaneContour[] | null = order(
        saved.sourceLineage, raw, chart, level, prepared.mesh.vertices,
      );
      if (found === null) continue;
      const other: IAutoMovieRecoverySavedSectionCutsBinding.IResult =
        bindRecoverySavedSectionCuts({ saved, contours: found, prepared, checkpoint });
      if (other.success || other.errors.some(({ kind }): boolean => kind === "cancelled"))
        return { bound: other, contours: other.success ? found : [] };
    }
    retry = { level, contours, sides };
    return { bound, contours: [] };
  };
}

interface IRetry {
  level: number;
  contours: IAutoMovieMeshPlaneContour[];
  sides: (IAutoMovieMeshPlaneContour[] | undefined)[];
}

type Cutter = (level: number) => IAutoMovieMeshPlaneContour[];

/** Put the curves in the order of their saved records, or return null when the faces differ. */
function order(
  records: readonly IAutoMovieRecoverySourceLineage[],
  contours: readonly IAutoMovieMeshPlaneContour[],
  heights: readonly number[],
  level: number,
  vertices: IAutoMovieRecoveryMeshIncidencePreparation.IResult["mesh"]["vertices"],
): IAutoMovieMeshPlaneContour[] | null {
  if (records.length !== contours.length) return null;
  // One face gives a cut beside every vertex one segment, so no two curves share a face.
  const owners: Map<string, IAutoMovieMeshPlaneContour> = new Map(
    contours.map((
      contour: IAutoMovieMeshPlaneContour,
    ): [string, IAutoMovieMeshPlaneContour] =>
      [name(contour.exactSourceTriangleIds!), contour]),
  );
  if (owners.size !== contours.length) return null;
  const found: IAutoMovieMeshPlaneContour[] = [];
  for (const record of records) {
    const index: number = record.contourIndex;
    if (!Number.isSafeInteger(index) || index < 0 || index >= records.length || found[index])
      return null;
    const key: string = name(record.exactSourceTriangleIds ?? record.sourceTriangleIds);
    const contour: IAutoMovieMeshPlaneContour | undefined = owners.get(key);
    if (contour === undefined) return null;
    owners.delete(key);
    const publication: IAutoMovieRecoverySourceLineage["publication"] = record.publication;
    if (publication.success || publication.type !== "degenerate" || contour.pts.length === 1) {
      found[index] = contour;
      continue;
    }
    // A limiting point must be the same physical vertex on every cut edge.
    const first: IAutoMovieMeshPlaneContour["pts"][number] = contour.pts[0]!;
    const vertex: number = heights[first.a] === level ? first.a : first.b;
    if (heights[vertex] !== level ||
      !contour.pts.every(({ a, b }): boolean =>
        (a === vertex && heights[b] !== level) || (b === vertex && heights[a] !== level)))
      return null;
    found[index] = {
      ...contour,
      closed: false,
      pts: [{ p: [...vertices[vertex]!], a: vertex, b: vertex, t: 0 }],
      ...(contour.orderedSegments === undefined ? {} : { orderedSegments: [] }),
    };
  }
  return found;
}

function name(faces: readonly number[]): string {
  return [...faces].sort((a: number, b: number): number => a - b).join(",");
}
