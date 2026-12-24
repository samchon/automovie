import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieCubicBezierCurve64,
  IAutoMovieMeshCriticalVertex,
  IAutoMovieMeshPlaneContour,
  IAutoMoviePlaneFrame,
  IAutoMovieRecoveryError,
  IAutoMovieRecoveryInput,
  IAutoMovieRecoveryMeshIncidencePreparation,
  IAutoMovieRecoveryMeshSections,
  IAutoMovieRecoveryOpenContinuation,
  IAutoMovieRecoveryOpenContinuationRow,
  IAutoMovieRecoveryOpenSlabGraph,
  IAutoMovieRecoveryScalarIndex,
  IAutoMovieResult,
} from "@automovie/interface";

import {
  prepareRecoveryMeshIncidence,
} from "../chart-topology/prepareRecoveryMeshIncidence";
import type { IRecoveryLevelContour } from "../level-sections/IRecoveryLevelContour";
import { cutRecoveryMeshLevel } from "../level-sections/cutRecoveryMeshLevel";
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
import { prepareRecoveryOpenSlabGraph } from "./prepareRecoveryOpenSlabGraph";

/** Measures adjacent open-arc transport at the saved stations. */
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
      policy[key].some((value: number, index: number): boolean => value !== input[key][index])
    )
      return refusePolicy(key);
  for (
    const key of
    ["stepMm", "toleranceMm", "chordToleranceMm", "maxSections", "maxSpans", "exactCoordinateAliases", "sourceOrientationSign", "cornerDegrees"] as const
  )
    if (policy[key] !== input[key]) return refusePolicy(key);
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
  const heights: number[] = measureRecoveryHeights(vertices, frame.n);
  const index: IAutoMovieRecoveryScalarIndex.ICreateResult = createRecoveryScalarIndex(
    mesh.triangles,
    heights,
  );
  const slice: ReturnType<typeof prepareCutExact> = prepareCutExact(
    mesh,
    heights,
  );
  const settled: number[] = settleRecoveryHeights(heights, vertices);
  const settledIndex: IAutoMovieRecoveryScalarIndex.ICreateResult = createRecoveryScalarIndex(
    mesh.triangles,
    settled,
  );
  /** Cut a saved station again, and find its open curves. */
  function recut(
    level: number,
    curves: readonly IAutoMovieCubicBezierCurve64[],
  ): IRecut {
    function limit(
      height: number,
      side: "below" | "above",
    ): IAutoMovieMeshPlaneContour[] {
      return cutRecoveryMeshLevel(mesh, settled, settledIndex.cut(height), height, side).map(
        (
          { closed, points }: IRecoveryLevelContour,
        ): IAutoMovieMeshPlaneContour => ({
          closed,
          pts: points,
        }),
      );
    }
    let best: IRecut | undefined;
    // A station can be the plane itself or one side of a height where the shape
    // changes, whose upper side is saved under the next number.
    for (const cut of [
      (): IAutoMovieMeshPlaneContour[] =>
        slice(moveRecoveryPlaneFrame(frame, level), level, index.cut(level)),
      (): IAutoMovieMeshPlaneContour[] => limit(level, "below"),
      (): IAutoMovieMeshPlaneContour[] => limit(level, "above"),
      (): IAutoMovieMeshPlaneContour[] =>
        limit(AutoMovieGeometryMath.adjacentFloat64(level, false), "above"),
    ]) {
      const contours: IAutoMovieMeshPlaneContour[] = cut();
      const arcs: IRecut["arcs"] = findRecoverySavedArcs(contours, curves);
      const count: number = arcs.filter((arc): boolean => arc !== null).length;
      if (best === undefined || count > best.count)
        best = { contours, arcs, count };
      if (count === curves.length) break;
    }
    return best!;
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
  const output: IAutoMovieRecoveryOpenContinuation = {
    criticalPolicy: "boundary-regular-path-v1",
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
  for (let i: number = 0; i < bundle.loft.sections.length; i++) {
    const level: number = bundle.loft.sections[i]!.coordinateMm;
    if (
      bundle.reports[i]!.coordinateMm !== level ||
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
      const support: Set<number> = new Set();
      for (const faces of pointFaces)
        for (const face of faces) support.add(face);
      if (arc === null) {
        row.defects.push(support);
        continue;
      }
      const { ordinal }: NonNullable<typeof arc> = arc;
      found.add(ordinal);
      row.ordinals.push(ordinal);
      row.arcs.push({
        faces: support,
        ends: [
          { a: points[0]!.a, b: points[0]!.b },
          { a: points.at(-1)!.a, b: points.at(-1)!.b },
        ],
      });
      for (
        let k: number = 1;
        k < points.length && signs[ordinal] === null;
        k++
      ) {
        const ti: number | undefined = [...pointFaces[k - 1]!].find(
          (face: number): boolean => pointFaces[k]!.has(face),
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
          ) * input.sourceOrientationSign;
        // Only a resolved side, positive or negative, orients the arc.
        if (sense > 0) signs[ordinal] = 1;
        else if (sense < 0) signs[ordinal] = -1;
      }
    }
    for (let j: number = 0; j < bundle.reports[i]!.open.length; j++)
      if (!found.has(j)) row.missing.push(j);
    output.orientations.push(signs);
    if (previous) {
      const beforeMm: number = bundle.loft.sections[i - 1]!.coordinateMm;
      const defects: Set<number>[] = [...previous.defects, ...row.defects];
      while (
        eventCursor < events.length &&
        events[eventCursor]!.level < beforeMm
      )
        eventCursor++;
      for (
        let j: number = eventCursor;
        j < events.length && events[j]!.level <= level;
        j++
      )
        defects.push(vertexFaces.get(events[j]!.vertex) ?? new Set());
      const observed: ReturnType<(typeof open)["value"]> = open.value({
        beforeMm,
        afterMm: level,
        before: previous.arcs,
        after: row.arcs,
        defects,
        candidates: index.slab(beforeMm, level),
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

interface IRecut {
  contours: IAutoMovieMeshPlaneContour[];
  arcs: ReturnType<typeof findRecoverySavedArcs>;
  count: number;
}
