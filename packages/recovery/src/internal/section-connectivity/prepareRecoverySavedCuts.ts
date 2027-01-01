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
  const failedCuts: { kind: "inPlane" | "beside"; level: number; contours: IAutoMovieMeshPlaneContour[] }[] = [];
  function remembered(kind: "inPlane" | "beside", level: number): IAutoMovieMeshPlaneContour[] | undefined {
    return failedCuts.find((entry) => entry.kind === kind && Object.is(entry.level, level))?.contours;
  }
  function remember(kind: "inPlane" | "beside", level: number, contours: IAutoMovieMeshPlaneContour[]): void {
    if (remembered(kind, level) === undefined) failedCuts.push({ kind, level, contours });
  }
  function forget(kind: "inPlane" | "beside", level: number): void {
    const index: number = failedCuts.findIndex((entry) => entry.kind === kind && Object.is(entry.level, level));
    if (index >= 0) failedCuts.splice(index, 1);
  }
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
    const contours: IAutoMovieMeshPlaneContour[] = remembered("inPlane", level) ?? inPlane(level);
    const bound: IAutoMovieRecoverySavedSectionCutsBinding.IResult =
      bindRecoverySavedSectionCuts({ saved, contours, prepared, checkpoint });
    if (
      bound.success ||
      bound.errors.some(({ kind }): boolean => kind === "cancelled")
    ) {
      forget("inPlane", level);
      return { bound, contours };
    }
    remember("inPlane", level, contours);
    if (saved.sourceLineage.length === 0) return { bound, contours };
    const cuts: (() => { level: number; contours: IAutoMovieMeshPlaneContour[] })[] = [
      (): { level: number; contours: IAutoMovieMeshPlaneContour[] } => ({ level, contours }),
      ...[false, true].map((up: boolean) => (): { level: number; contours: IAutoMovieMeshPlaneContour[] } => {
        const target: number = AutoMovieGeometryMath.adjacentFloat64(level, up);
        return {
          level: target,
          contours: remembered("beside", target) ??
            (beside ??= prepare(settleRecoveryHeights(heights, prepared.mesh.vertices)))(target),
        };
      }),
    ];
    for (const cut of cuts) {
      const { level: cutLevel, contours: cutContours }: { level: number; contours: IAutoMovieMeshPlaneContour[] } = cut();
      const found: IAutoMovieMeshPlaneContour[] | null = order(
        saved.sourceLineage,
        cutContours,
      );
      if (found === null) {
        if (!Object.is(cutLevel, level) || cutContours !== contours) remember("beside", cutLevel, cutContours);
        continue;
      }
      const other: IAutoMovieRecoverySavedSectionCutsBinding.IResult =
        bindRecoverySavedSectionCuts({
          saved,
          contours: found,
          prepared,
          checkpoint,
        });
      if (
        other.success ||
        other.errors.some(({ kind }): boolean => kind === "cancelled")
      ) {
        forget("inPlane", level);
        if (cutContours !== contours) forget("beside", cutLevel);
        return { bound: other, contours: found };
      }
      if (cutContours !== contours) remember("beside", cutLevel, cutContours);
    }
    return { bound, contours };
  };
}

type Cutter = (level: number) => IAutoMovieMeshPlaneContour[];

/** Put the curves in the order of their saved records, or return null when the faces differ. */
function order(
  records: readonly IAutoMovieRecoverySourceLineage[],
  contours: readonly IAutoMovieMeshPlaneContour[],
): IAutoMovieMeshPlaneContour[] | null {
  if (records.length !== contours.length) return null;
  // One face gives a cut beside every vertex one segment, so no two curves share a face.
  const owners: Map<string, IAutoMovieMeshPlaneContour> = new Map(
    contours.map((
      contour: IAutoMovieMeshPlaneContour,
    ): [string, IAutoMovieMeshPlaneContour] =>
      [name(contour.exactSourceTriangleIds!), contour]),
  );
  const found: IAutoMovieMeshPlaneContour[] = [];
  for (const record of records) {
    const contour: IAutoMovieMeshPlaneContour | undefined =
      owners.get(
        name(record.exactSourceTriangleIds ?? record.sourceTriangleIds),
      );
    if (contour === undefined) return null;
    found[record.contourIndex] = joinPoints(contour, record.publication);
  }
  return found;
}

function name(faces: readonly number[]): string {
  return [...faces].sort((a: number, b: number): number => a - b).join(",");
}

/** A curve that was saved as a contact has all its points in one place. */
function joinPoints(
  contour: IAutoMovieMeshPlaneContour,
  publication: IAutoMovieRecoverySourceLineage["publication"],
): IAutoMovieMeshPlaneContour {
  if (publication.success || publication.type !== "degenerate") return contour;
  const [first]: IAutoMovieMeshPlaneContour["pts"] = contour.pts;
  return {
    ...contour,
    closed: false,
    pts: [first!],
    ...(contour.orderedSegments === undefined ? {} : { orderedSegments: [] }),
  };
}
