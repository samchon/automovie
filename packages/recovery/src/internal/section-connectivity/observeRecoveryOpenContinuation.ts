import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieCubicBezierCurve64,
  IAutoMoviePlaneFrame,
  IAutoMovieResult,
} from "@automovie/interface";
import type {
  IAutoMovieMeshCriticalVertex,
  IAutoMovieMeshPlaneContour,
  IAutoMovieRecoveryError,
  IAutoMovieRecoveryInput,
  IAutoMovieRecoveryLevel,
  IAutoMovieRecoveryMeshIncidencePreparation,
  IAutoMovieRecoveryMeshSections,
  IAutoMovieRecoveryOpenContinuation,
  IAutoMovieRecoveryOpenContinuationRow,
  IAutoMovieRecoveryOpenCurvePair,
  IAutoMovieRecoveryOpenCurveTip,
  IAutoMovieRecoveryOpenSlabGraph,
  IAutoMovieRecoveryScalarIndex,
} from "../contracts";

import {
  prepareRecoveryMeshIncidence,
} from "../chart-topology/prepareRecoveryMeshIncidence";
import type { IRecoveryLevelContour } from "../level-sections/IRecoveryLevelContour";
import type { IRecoveryLevelGroup } from "../level-sections/IRecoveryLevelGroup";
import { cutRecoveryMeshLevel } from "../level-sections/cutRecoveryMeshLevel";
import { groupRecoveryLevelContours } from "../level-sections/groupRecoveryLevelContours";
import { traceRecoveryLevelBorders } from "../level-sections/traceRecoveryLevelBorders";
import { createRecoveryPlaneFrame } from "../mesh-measurement/createRecoveryPlaneFrame";
import {
  findRecoveryCriticalVertices,
} from "../mesh-measurement/findRecoveryCriticalVertices";
import { measureRecoveryHeights } from "../mesh-measurement/measureRecoveryHeights";
import { moveRecoveryPlaneFrame } from "../mesh-measurement/moveRecoveryPlaneFrame";
import { settleRecoveryHeights } from "../mesh-measurement/settleRecoveryHeights";
import { prepareCutExact } from "../mesh-observations/prepareCutExact";
import { keyRecoveryMeshEdge } from "../mesh-topology/keyRecoveryMeshEdge";
import { refuseRecoveryAdmission } from "../operation-results/refuseRecoveryAdmission";
import { createRecoveryScalarIndex } from "../scalar-intervals/createRecoveryScalarIndex";
import { findRecoverySavedArcs } from "./findRecoverySavedArcs";
import { invalidRecoveryOpenLevel } from "./invalidRecoveryOpenLevel";
import { prepareRecoveryOpenSlabGraph } from "./prepareRecoveryOpenSlabGraph";

/**
 * Measures adjacent open-arc transport at the saved stations.
 *
 * Between two cuts of different height the source surface decides which arcs
 * belong together and where one ends in a point. Between the two cuts of one
 * height nothing is measured: the bundle's levels already say which arcs go on.
 */
export function observeRecoveryOpenContinuation(
  input: IAutoMovieRecoveryInput,
  bundle: IAutoMovieRecoveryMeshSections,
  progress?: (completed: number, total: number) => void,
): IAutoMovieResult<IAutoMovieRecoveryOpenContinuation, IAutoMovieRecoveryError.IAdmission, IAutoMovieRecoveryOpenContinuation | null> {
  if (
    bundle.reports.length !== bundle.loft.sections.length ||
    bundle.loft.sections.length < 2
  )
    return refuseRecoveryAdmission("$input.bundle.reports", { reports: bundle.reports.length, sections: bundle.loft.sections.length },
      "At least two saved stations with one report per section.", "Aligned saved section observations are required",
      "Load section coefficients and observations from the same saved artifact.");
  const policy: IAutoMovieRecoveryMeshSections["policy"] = bundle.policy;
  for (const key of ["axis", "reference"] as const)
    if (
      policy[key].length !== 3 || input[key].length !== 3 ||
      policy[key].some((value: number, index: number): boolean => value !== input[key][index])
    )
      return refusePolicy(key);
  for (
    const key of
    ["stepMm", "toleranceMm", "chordToleranceMm", "maxSections", "maxSpans", "exactCoordinateAliases", "sourceOrientationSign", "cornerDegrees"] as const
  )
    if ((key === "sourceOrientationSign" && policy[key] !== 1 && policy[key] !== -1) ||
      policy[key] !== input[key]) return refusePolicy(key);
  function refusePolicy(
    key: "axis" | "reference" | "stepMm" | "toleranceMm" | "chordToleranceMm" | "maxSections" | "maxSpans" | "exactCoordinateAliases" | "sourceOrientationSign" | "cornerDegrees",
  ): IAutoMovieResult.IFailure<null, IAutoMovieRecoveryError.IAdmission> {
    return refuseRecoveryAdmission(
      `$input.bundle.policy.${key}`,
      { saved: policy[key], requested: input[key] },
      "The registration and fitting value recorded in the section bundle.",
      "Saved fitting and station policy must remain unchanged",
      "Resume with the original policy or acquire a new section bundle.",
    );
  }
  for (const key of ["sourceIdentity", "sourceSelectionIdentity"] as const) {
    const requested: string | undefined = input[key];
    const saved: string | undefined = policy[key];
    if (requested === undefined || requested.length === 0)
      return refuseRecoveryAdmission(
        `$input.${key}`,
        requested,
        "The caller-attested source identity verified before observation.",
        "Open continuation requires a caller-attested source identity",
        "Supply the verified source and selection identities of the section bundle.",
      );
    if (saved !== requested)
      return refuseRecoveryAdmission(
        `$input.bundle.policy.${key}`,
        { saved, requested },
        "The same caller-attested source identity as the section bundle.",
        "Saved section bundle belongs to another source revision or selection",
        "Use the section bundle from the supplied source revision and selection.",
      );
  }
  const vertices: IAutoMovieRecoveryInput["verticesMm"] = input.verticesMm;
  const { canon, mesh, faceEdges, vertexFaces }: IAutoMovieRecoveryMeshIncidencePreparation.IResult =
    prepareRecoveryMeshIncidence(input, vertices);
  const registered: ReturnType<typeof createRecoveryPlaneFrame> = createRecoveryPlaneFrame(
    [0, 0, 0],
    input.axis,
    input.reference,
    "$input.axis",
  );
  if (!registered.success) return registered;
  const frame: IAutoMoviePlaneFrame = registered.value;
  const measured: number[] = measureRecoveryHeights(vertices, frame.n);
  const measuredIndex: IAutoMovieRecoveryScalarIndex.ICreateResult = createRecoveryScalarIndex(
    mesh.triangles,
    measured,
  );
  const slice: ReturnType<typeof prepareCutExact> = prepareCutExact(
    mesh,
    measured,
  );
  const heights: number[] = settleRecoveryHeights(measured, vertices);
  const index: IAutoMovieRecoveryScalarIndex.ICreateResult = createRecoveryScalarIndex(
    mesh.triangles,
    heights,
  );
  // Two sections of one height are the plane as it is reached from below and as
  // it is left above.
  const sides: Map<number, { heightMm: number; side: "below" | "above" }> = new Map();
  const levels: Map<number, IAutoMovieRecoveryLevel> = new Map();
  for (const [i, level] of (bundle.levels ?? []).entries()) {
    if (Object.is(level.beforeMm, level.afterMm) ||
      sides.has(level.beforeMm) || sides.has(level.afterMm) || levels.has(level.afterMm))
      return refuseRecoveryAdmission(`$input.bundle.levels[${i}]`,
        { beforeMm: level.beforeMm, afterMm: level.afterMm, coordinateMm: level.coordinateMm },
        "Unique before and after addresses for each saved level.",
        "Saved level addresses overlap or repeat",
        "Keep one cut side mapping for each saved station.");
    sides.set(level.beforeMm, { heightMm: level.coordinateMm, side: "below" });
    sides.set(level.afterMm, { heightMm: level.coordinateMm, side: "above" });
    levels.set(level.afterMm, level);
  }
  const invalid: number | null = invalidRecoveryOpenLevel(bundle);
  if (invalid !== null)
    return refuseRecoveryAdmission(`$input.bundle.levels[${invalid}]`, invalid,
      "Adjacent saved stations and distinct open arc ordinals.",
      "A level does not match its saved sections or curves",
      "Restore the level pieces from the same observation.");
  /** Each height is cut once from each side, and its curves are grouped once. */
  const cutLevels: Record<"below" | "above", Map<number, IRecoveryLevelContour[]>> = {
    below: new Map(),
    above: new Map(),
  };
  const met: Map<number, IMeeting> = new Map();
  function limit(
    height: number,
    side: "below" | "above",
    faces?: readonly number[],
  ): IRecoveryLevelContour[] {
    const cached: IRecoveryLevelContour[] | undefined = cutLevels[side].get(height);
    if (cached) return cached;
    const active: readonly number[] = faces ?? index.cut(height);
    let vertexAtHeight: boolean = false;
    for (const face of active) {
      for (const address of mesh.triangles[face]!) {
        if (heights[canon[address]!] === height) {
          vertexAtHeight = true;
          break;
        }
      }
      if (vertexAtHeight) break;
    }
    const contours: IRecoveryLevelContour[] = cutRecoveryMeshLevel(mesh, heights, active, height, side);
    if (!vertexAtHeight) {
      cutLevels.below.set(height, contours);
      cutLevels.above.set(height, contours);
    } else cutLevels[side].set(height, contours);
    return contours;
  }
  function meet(height: number): IMeeting {
    const known: IMeeting | undefined = met.get(height);
    if (known) return known;
    const faces: readonly number[] = index.cut(height);
    const below: IRecoveryLevelContour[] = limit(height, "below", faces);
    const above: IRecoveryLevelContour[] = limit(height, "above", faces);
    const flat: number[] = faces.filter((face: number): boolean =>
      mesh.triangles[face]!.every(
        (vertex: number): boolean => heights[vertex] === height,
      ),
    );
    const meeting: IMeeting = {
      below,
      above,
      groups: groupRecoveryLevelContours(
        mesh,
        below,
        above,
        flat,
        traceRecoveryLevelBorders(mesh, heights, faces, height),
      ),
    };
    met.set(height, meeting);
    return meeting;
  }
  const changing: Map<number, boolean> = new Map();
  /** Whether any curve starts, ends, divides or joins at a height, except at a point. */
  function changesAt(height: number): boolean {
    let known: boolean | undefined = changing.get(height);
    if (known === undefined) {
      known =
        meet(height).groups.some((
        { kind }: IRecoveryLevelGroup,
      ): boolean => kind === "change");
      changing.set(height, known);
    }
    return known;
  }
  /** Cut where every curve goes on, with the faces on both sides of the plane. */
  function pass({ below, above, groups }: IMeeting): IRecoveryLevelContour[] {
    return groups.flatMap(
      (group: IRecoveryLevelGroup): IRecoveryLevelContour[] =>
        group.kind === "tip"
          ? []
          : group.kind === "pass"
            ? [
                {
                  ...below[group.below[0]!]!,
                  faces: new Set([
                    ...below[group.below[0]!]!.faces,
                    ...above[group.above[0]!]!.faces,
                  ]),
                },
              ]
            : group.below.map((i: number): IRecoveryLevelContour => below[i]!),
    );
  }
  function plain(contours: readonly IRecoveryLevelContour[]): IRecutContour[] {
    return contours.map(
      ({ closed, points, rims, faces }: IRecoveryLevelContour): IRecutContour => ({
        closed,
        pts: points,
        rims,
        faces,
      }),
    );
  }
  /** Cut a saved station again, and find its open curves. */
  function recut(
    level: number,
    curves: readonly IAutoMovieCubicBezierCurve64[],
  ): IRecut {
    function match(contours: IRecutContour[]): IRecut {
      const arcs: IRecut["arcs"] = findRecoverySavedArcs(contours, curves);
      const count: number = arcs.filter((arc): boolean => arc !== null).length;
      return { contours, arcs, count };
    }
    const known: { heightMm: number; side: "below" | "above" } | undefined = sides.get(
      level,
    );
    if (known) return match(plain(limit(known.heightMm, known.side)));
    // A bundle can have been saved without its levels, or cut without settled heights.
    const cuts: IMeeting = meet(level);
    let best: IRecut = match(plain(pass(cuts)));
    if (best.count === curves.length) return best;
    function tryCut(contours: IRecutContour[]): void {
      const candidate: IRecut = match(contours);
      if (candidate.count > best.count) best = candidate;
    }
    tryCut(plain(cuts.above));
    if (best.count < curves.length)
      tryCut(plain(limit(AutoMovieGeometryMath.adjacentFloat64(level, false), "above")));
    if (best.count < curves.length)
      tryCut(slice(moveRecoveryPlaneFrame(frame, level), level, measuredIndex.cut(level)));
    return best;
  }
  const open: ReturnType<typeof prepareRecoveryOpenSlabGraph> = prepareRecoveryOpenSlabGraph(
    {
      vertices,
      triangles: mesh.triangles,
      canon,
      heights,
    },
  );
  if (!open.success) return open;
  const events: IAutoMovieMeshCriticalVertex[] = findRecoveryCriticalVertices(
    mesh,
    frame.n,
    heights,
  );
  // A corner of the border ends a curve between two cuts; any other event there is not covered.
  const corners: Set<number> = new Set(
    events.flatMap(
      (
        { border, flat, lower, upper, vertex }: IAutoMovieMeshCriticalVertex,
      ): number[] =>
        border && !flat && (lower === 0 || upper === 0) ? [vertex] : [],
    ),
  );
  const sign: 1 | -1 = policy.sourceOrientationSign;
  const output: IAutoMovieRecoveryOpenContinuation = {
    frame: {
      axis: [...policy.axis],
      reference: [...policy.reference],
      sourceOrientationSign: sign,
    },
    sourceIdentity: input.sourceIdentity!,
    sourceSelectionIdentity: input.sourceSelectionIdentity!,
    stations: bundle.loft.sections.map((section) => {
      const mapped: { heightMm: number; side: "below" | "above" } | undefined = sides.get(section.coordinateMm);
      return {
        coordinateMm: section.coordinateMm,
        heightMm: mapped?.heightMm ?? section.coordinateMm,
        side: mapped?.side ?? null,
      };
    }),
    intervals: [],
    orientations: [],
    diagnostics: [
      "Unresolved open-observation groups include components with no open boundary arcs; closed-section surfaces are generated independently. These counts are not a count of remaining whole-model holes.",
    ],
    resolutionMm: input.chordToleranceMm,
    maxVerticesPerRun: input.maxVerticesPerRun ?? 2_000_000,
  };
  let previous: IAutoMovieRecoveryOpenContinuationRow | undefined,
    eventCursor: number = 0;
  const heightOf = (coordinateMm: number): number => sides.get(coordinateMm)?.heightMm ??
    coordinateMm;
  for (let i: number = 0; i < bundle.loft.sections.length; i++) {
    const level: number = bundle.loft.sections[i]!.coordinateMm;
    const representable: boolean = Math.abs(level) < Infinity;
    if (
      !Object.is(bundle.reports[i]!.coordinateMm, level) ||
      !representable ||
      (i > 0 && level <= bundle.loft.sections[i - 1]!.coordinateMm)
    )
      return retain(refuseRecoveryAdmission(`$input.bundle.reports[${i}].coordinateMm`,
        { report: bundle.reports[i]!.coordinateMm, station: level, prior: bundle.loft.sections[i - 1]?.coordinateMm },
        "Matching reports and strictly increasing coordinates in millimetres.", "Increasing aligned saved stations required",
        "Load the reports in the original ascending section order."));
    const curves: IAutoMovieCubicBezierCurve64[] = bundle.reports[i]!.open.map(
      (
        fit: (typeof bundle.reports)[number]["open"][number],
      ): IAutoMovieCubicBezierCurve64 => fit.curve,
    );
    const empty: number = curves.findIndex(
      ({ spans }: IAutoMovieCubicBezierCurve64): boolean => spans.length === 0,
    );
    if (empty >= 0)
      return retain(refuseRecoveryAdmission(`$input.bundle.reports[${i}].open[${empty}].curve.spans`, 0,
        "A saved open curve with at least one cubic span.", "The saved open curve has no endpoint geometry",
        "Restore the original saved cubic coefficients before observing continuation."));
    const { contours, arcs }: IRecut = recut(level, curves);
    const row: IAutoMovieRecoveryOpenContinuationRow = {
      arcs: [],
      ordinals: [],
      missing: [],
      defects: [],
    };
    const signs: (1 | -1 | null)[] = bundle.reports[i]!.open.map(
      (): null => null,
    );
    const found: Set<number> = new Set();
    for (let ci: number = 0; ci < contours.length; ci++) {
      const contour: (typeof contours)[number] = contours[ci]!;
      const arc: IRecut["arcs"][number] = arcs[ci]!;
      const points: IAutoMovieMeshPlaneContour["pts"] = arc?.points ??
        contour.pts;
      const pointFaces: Set<number>[] = points.map(
        (p: (typeof points)[number]): Set<number> =>
          p.a === p.b
            ? (vertexFaces.get(p.a) ?? new Set())
            : (faceEdges.get(keyRecoveryMeshEdge(p.a, p.b)) ?? new Set()),
      );
      const support: ReadonlySet<number> = contour.faces ?? new Set(
        pointFaces.flatMap((faces: Set<number>): number[] => [...faces]),
      );
      if (arc === null) {
        // One point alone is a corner that ends at this very height.
        if (points.length > 1 || !corners.has(points[0]!.a))
          row.defects.push(new Set(support));
        continue;
      }
      const { ordinal }: NonNullable<typeof arc> = arc;
      const [first, last]: [number, number][] = contour.rims === undefined
        ? []
        : points[0] === contour.pts[0]
          ? contour.rims
          : [contour.rims[1], contour.rims[0]];
      found.add(ordinal);
      row.ordinals.push(ordinal);
      row.arcs.push({
        faces: support,
        ends: [
          { a: points[0]!.a, b: points[0]!.b, rim: first },
          { a: points.at(-1)!.a, b: points.at(-1)!.b, rim: last },
        ],
      });
      for (
        let k: number = 1;
        k < points.length && signs[ordinal] === null;
        k++
      ) {
        const ti: number | undefined = [...pointFaces[k - 1]!].find(
          (face: number): boolean => support.has(face) && pointFaces[k]!.has(face),
        );
        if (ti === undefined) continue;
        const triangle: IAutoMovieRecoveryInput["triangles"][number] =
          mesh.triangles[ti]!;
        const a: Readonly<AutoMovieVector3Tuple> = vertices[triangle[0]]!,
          b: Readonly<AutoMovieVector3Tuple> = vertices[triangle[1]]!,
          c: Readonly<AutoMovieVector3Tuple> = vertices[triangle[2]]!;
        const u: number[] = b.map((x: number, j: number): number => x - a[j]!),
          v: number[] = c.map((x: number, j: number): number => x - a[j]!);
        const n: number[] = [
          u[1]! * v[2]! - u[2]! * v[1]!,
          u[2]! * v[0]! - u[0]! * v[2]!,
          u[0]! * v[1]! - u[1]! * v[0]!,
        ];
        const t: number[] = [
          frame.n[1] * n[2]! - frame.n[2] * n[1]!,
          frame.n[2] * n[0]! - frame.n[0] * n[2]!,
          frame.n[0] * n[1]! - frame.n[1] * n[0]!,
        ];
        const sense: number =
          points[k]!.p.reduce(
            (sum: number, x: number, j: number): number =>
              sum + (x - points[k - 1]!.p[j]!) * t[j]!,
            0,
          ) * sign;
        // Only a resolved side, positive or negative, orients the arc.
        if (sense > 0) signs[ordinal] = 1;
        else if (sense < 0) signs[ordinal] = -1;
      }
    }
    for (let j: number = 0; j < bundle.reports[i]!.open.length; j++)
      if (!found.has(j)) row.missing.push(j);
    output.orientations.push(signs);
    const joint: IAutoMovieRecoveryLevel | undefined = levels.get(level);
    if (
      previous &&
      joint !== undefined &&
      joint.beforeMm === bundle.loft.sections[i -
      1]!.coordinateMm
    ) {
      const lower: IAutoMovieRecoveryMeshSections["reports"][number]["open"] = bundle.reports[i -
        1]!.open;
      output.intervals.push({
        beforeSection: i - 1,
        afterSection: i,
        pairs: (joint.pieces ?? []).flatMap(
          (
            { before, after, continues }: IAutoMovieRecoveryLevel.IPiece,
          ): IAutoMovieRecoveryOpenCurvePair[] =>
            continues && before.length === 1 && after.length === 1
              ? [
                  {
                    before: before[0]!,
                    after: after[0]!,
                    reverseAfter: opposes(
                      lower[before[0]!]!.curve,
                      curves[after[0]!]!,
                    ),
                  },
                ]
              : [],
        ),
        unresolved: [],
      });
    } else if (previous) {
      const beforeMm: number = heightOf(
        bundle.loft.sections[i - 1]!.coordinateMm,
      ),
        afterMm: number = heightOf(level);
      const defects: Set<number>[] = [...previous.defects, ...row.defects];
      while (
        eventCursor < events.length &&
        events[eventCursor]!.level < beforeMm
      )
        eventCursor++;
      for (
        let j: number = eventCursor;
        j < events.length && events[j]!.level <= afterMm;
        j++
      ) {
        const { vertex, level: at, lower: under, upper: over, flat, manifold, border, planar }: IAutoMovieMeshCriticalVertex = events[j]!;
        const inside: boolean = at > beforeMm && at < afterMm,
          point: boolean = !flat && (under === 0 || over === 0);
        if (
          (!manifold &&
          !border &&
          !planar) ||
          (inside &&
          !corners.has(vertex) &&
          (point ||
          changesAt(at)))
        )
          defects.push(vertexFaces.get(vertex) ?? new Set());
      }
      const observed: ReturnType<(typeof open)["value"]> = open.value({
        beforeMm,
        afterMm,
        before: previous.arcs,
        after: row.arcs,
        defects,
        candidates: index.slab(beforeMm, afterMm),
      });
      if (!observed.success) return retain(observed);
      const slab: IAutoMovieRecoveryOpenSlabGraph.IResult = observed.value;
      const interval: IAutoMovieRecoveryOpenContinuation["intervals"][number] =
        {
          beforeSection: i - 1,
          afterSection: i,
          pairs: slab.pairs.map(
            (
              pair: IAutoMovieRecoveryOpenSlabGraph.IResult["pairs"][number],
            ): IAutoMovieRecoveryOpenSlabGraph.IResult["pairs"][number] => ({
              before: previous!.ordinals[pair.before]!,
              after: row.ordinals[pair.after]!,
              reverseAfter: pair.reverseAfter,
            }),
          ),
          ...(slab.tips.length === 0
            ? {}
            : {
                tips: slab.tips.map(
                  (
                    { side, arc, vertex }: IAutoMovieRecoveryOpenSlabGraph.IResultTip,
                  ): IAutoMovieRecoveryOpenCurveTip => ({
                    side,
                    arc: (side === "before" ? previous! : row).ordinals[arc]!,
                    coordinateMm: heights[vertex]!,
                    pointMm: [...vertices[vertex]!],
                  }),
                ),
              }),
          unresolved: slab.unresolved.map(
            (
              group: IAutoMovieRecoveryOpenSlabGraph.IResult["unresolved"][number],
            ): IAutoMovieRecoveryOpenSlabGraph.IResult["unresolved"][number] => ({
              before: group.before.map(
                (j: number): number => previous!.ordinals[j]!,
              ),
              after: group.after.map((j: number): number => row.ordinals[j]!),
              reason: group.reason,
            }),
          ),
        };
      if (previous.missing.length || row.missing.length)
        interval.unresolved.push({
          before: previous.missing,
          after: row.missing,
          reason:
            "Saved open coefficients have no identical endpoint-bound source observation",
        });
      output.intervals.push(interval);
      for (const diagnostic of slab.diagnostics ?? [])
        output.diagnostics.push(diagnostic);
    }
    previous = row;
    progress?.(i + 1, bundle.loft.sections.length);
  }
  return { success: true, value: output };

  function retain(
    refusal: IAutoMovieResult.IFailure<null, IAutoMovieRecoveryError.IAdmission>,
  ): IAutoMovieResult.IFailure<IAutoMovieRecoveryOpenContinuation | null, IAutoMovieRecoveryError.IAdmission> {
    return {
      ...refusal,
      value: output.orientations.length === 0 ? null : output,
    };
  }
}

/** Whether one of two curves along the same line runs against the other. */
function opposes(
  a: IAutoMovieCubicBezierCurve64,
  b: IAutoMovieCubicBezierCurve64,
): boolean {
  const start: Readonly<AutoMovieVector3Tuple> = a.spans[0]![0],
    end: Readonly<AutoMovieVector3Tuple> = b.spans[0]![0];
  return start.some((x: number, axis: number): boolean => x !== end[axis]);
}

interface IRecutContour extends IAutoMovieMeshPlaneContour {
  /** The border edges over which it leaves the mesh, where the cut knows them. */
  rims?: IRecoveryLevelContour["rims"];

  /** The faces it runs through, where the cut knows them. */
  faces?: ReadonlySet<number>;
}

interface IRecut {
  contours: IRecutContour[];
  arcs: ReturnType<typeof findRecoverySavedArcs>;
  count: number;
}

/** The curves of one height from both sides, and how they belong together. */
interface IMeeting {
  below: IRecoveryLevelContour[];
  above: IRecoveryLevelContour[];
  groups: IRecoveryLevelGroup[];
}
