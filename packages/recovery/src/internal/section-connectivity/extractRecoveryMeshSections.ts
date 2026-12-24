import {
  AutoMovieGeometryMath,
  AutoMovieGeometryPlanarArea,
} from "@automovie/geometry";
import type {
  AutoMovieRecoveryBudgetCallback,
  AutoMovieVector2Tuple,
  IAutoMovieContourLoft64,
  IAutoMovieMeshCriticalVertex,
  IAutoMovieMeshPlaneContour,
  IAutoMovieMeshPlaneIntersection,
  IAutoMoviePlaneFrame,
  IAutoMovieRecoveryError,
  IAutoMovieRecoveryInput,
  IAutoMovieRecoveryLevel,
  IAutoMovieRecoveryMeshIncidencePreparation,
  IAutoMovieRecoveryMeshSections,
  IAutoMovieRecoveryScalarIndex,
  IAutoMovieRecoverySlabConnectivityGroup,
  IAutoMovieRecoverySourceLineage,
  IAutoMovieResult,
} from "@automovie/interface";

import {
  prepareRecoveryMeshIncidence,
} from "../chart-topology/prepareRecoveryMeshIncidence";
import type { IRecoveryLevelContour } from "../level-sections/IRecoveryLevelContour";
import type { IRecoveryLevelGroup } from "../level-sections/IRecoveryLevelGroup";
import type { IRecoveryLevelPlan } from "../level-sections/IRecoveryLevelPlan";
import { findRecoveryLevelJunctions } from "../level-sections/findRecoveryLevelJunctions";
import { planRecoveryLevels } from "../level-sections/planRecoveryLevels";
import { createRecoveryPlaneFrame } from "../mesh-measurement/createRecoveryPlaneFrame";
import {
  findRecoveryCriticalVertices,
} from "../mesh-measurement/findRecoveryCriticalVertices";
import { measureRecoveryHeights } from "../mesh-measurement/measureRecoveryHeights";
import { moveRecoveryPlaneFrame } from "../mesh-measurement/moveRecoveryPlaneFrame";
import { projectRecoveryPlanePoint } from "../mesh-measurement/projectRecoveryPlanePoint";
import { settleRecoveryHeights } from "../mesh-measurement/settleRecoveryHeights";
import type { IRecoveryTriangleSelection } from "../mesh-observations/IRecoveryTriangleSelection";
import {
  createRecoveryObservationPolicy,
} from "../mesh-observations/createRecoveryObservationPolicy";
import { selectRecoveryTriangles } from "../mesh-observations/selectRecoveryTriangles";
import { refuseRecoveryAdmission } from "../operation-results/refuseRecoveryAdmission";
import { undecidedRecoveryFinding } from "../operation-results/undecidedRecoveryFinding";
import { createRecoveryScalarIndex } from "../scalar-intervals/createRecoveryScalarIndex";
import { observeRecoverySection } from "./observeRecoverySection";
import { prepareRecoverySlabGraph } from "./prepareRecoverySlabGraph";

/**
 * Extract cubic contour observations from a registered source mesh in
 * millimetres.
 *
 * The mesh is cut at the caller's step, at every height where its shape changes
 * and at the foot of every cone. A height of change has two cuts, one from each
 * side, and is listed in `levels`; only pieces of its plane lie between them.
 * A triangle that names a missing vertex is left out with a finding.
 */
export function extractRecoveryMeshSections(
  input: IAutoMovieRecoveryInput,
  progress?: AutoMovieRecoveryBudgetCallback.Progress,
  sectionLimit?: number,
  onSourceLineage?: (
    observation: IAutoMovieRecoverySourceLineage,
  ) => AutoMovieRecoveryBudgetCallback.ICheckpointStatus,
): IAutoMovieResult<
  IAutoMovieRecoveryMeshSections,
  | IAutoMovieRecoveryError.ICancelled
  | IAutoMovieRecoveryError.IAdmission
  | IAutoMovieRecoveryError.IUndecided,
  IAutoMovieRecoveryMeshSections | null
> {
  if (sectionLimit !== undefined && sectionLimit < 2)
    return refuseRecoveryAdmission("$input.sectionLimit", sectionLimit,
      "At least two retained automatic stations.", "A checkpoint needs at least two automatic stations",
      "Set sectionLimit to at least two or omit it.");
  if (input.stepMm <= 0)
    return refuseRecoveryAdmission("$input.stepMm", input.stepMm,
      "A positive station step in millimetres.", "Invalid automatic section policy",
      "Provide a positive station step.");
  if (input.cornerDegrees <= 0 || input.cornerDegrees >= 180)
    return refuseRecoveryAdmission("$input.cornerDegrees", input.cornerDegrees,
      "A corner angle strictly between zero and 180 degrees.", "Invalid automatic section policy",
      "Set the corner angle inside the open interval (0, 180).");
  if (input.maxSections < 2)
    return refuseRecoveryAdmission("$input.maxSections", input.maxSections,
      "Capacity for at least two automatic stations.", "Invalid automatic section policy",
      "Allow at least two sections.");
  const registered: ReturnType<typeof createRecoveryPlaneFrame> = createRecoveryPlaneFrame(
    [0, 0, 0],
    input.axis,
    input.reference,
    "$input.axis",
  );
  if (!registered.success) return registered;
  const frame: IAutoMoviePlaneFrame = registered.value;
  const vertices: typeof input.verticesMm = input.verticesMm;
  if (vertices.length === 0)
    return refuseRecoveryAdmission("$input.verticesMm", 0, "A nonempty registered mesh.",
      "Physical mesh positions required", "Supply the source mesh positions in millimetres.");
  if (input.triangles.length === 0)
    return refuseRecoveryAdmission("$input.triangles", 0, "A nonempty source face list.",
      "Valid source triangle addresses required", "Supply the registered vertex addresses of the source triangles.");
  const selection: IRecoveryTriangleSelection = selectRecoveryTriangles(input);
  if (selection.triangles.length === 0)
    return { success: false, value: null, errors: selection.findings };
  const observeLineage: typeof onSourceLineage = onSourceLineage &&
    ((
      record: IAutoMovieRecoverySourceLineage,
    ): AutoMovieRecoveryBudgetCallback.ICheckpointStatus =>
      onSourceLineage(selection.restoreLineage(record)));
  const {
    aliases,
    canon,
    mesh,
    faceEdges,
    vertexFaces,
  }: IAutoMovieRecoveryMeshIncidencePreparation.IResult =
    prepareRecoveryMeshIncidence(
      {
        triangles: selection.triangles,
        exactCoordinateAliases: input.exactCoordinateAliases,
      },
      vertices,
    );
  const scalarHeights: number[] = settleRecoveryHeights(
    measureRecoveryHeights(vertices, frame.n),
    vertices,
  );
  const scalarIndex: IAutoMovieRecoveryScalarIndex.ICreateResult = createRecoveryScalarIndex(
    mesh.triangles,
    scalarHeights,
  );
  const slab: ReturnType<typeof prepareRecoverySlabGraph> = prepareRecoverySlabGraph(
    {
      triangles: mesh.triangles,
      canon,
      heights: scalarHeights,
    },
  );
  if (!slab.success) return slab;
  const heights: number[] = [...new Set(scalarHeights)].sort(
    (a: number, b: number): number => a - b,
  );
  const low: number = heights[0]!,
    high: number = heights[heights.length - 1]!;
  if (high <= low)
    return refuseRecoveryAdmission("$input.axis", { low, high },
      "Positive physical extent along the sweep axis.", "Mesh sweep has no representable physical extent",
      "Choose a sweep axis with distinct source heights.");
  // Checked before any cut, since the plan holds one entry per station.
  const nominal: number = Math.ceil((high - low) / input.stepMm);
  if (nominal > input.maxSections)
    return undecidedRecoveryFinding(
      "$input.maxSections",
      { termination: "exhausted", required: nominal, limit: input.maxSections, unit: "sections" },
      "Capacity for the nominal station count.",
      "Nominal station budget exhausted",
      "Increase the section capacity or increase the station step.",
    );
  const diagnostics: string[] = [
    "Cut convention: a vertex at the height of a cut lies beyond it, seen from either side. Heights that differ only by rounding count as equal.",
    "Exact positional aliases can join touching components; they establish incidence only and displace no positions.",
    "Face orientation follows the registered material-side sign; mixed shells are not silently repaired.",
    "Within-section estimates do not bound between-section surfaces or certify source embedding.",
  ];
  const topologyGaps: IAutoMovieRecoveryMeshSections["topologyGaps"] = [];
  const criticals: IAutoMovieMeshCriticalVertex[] = findRecoveryCriticalVertices(
    mesh,
    frame.n,
    scalarHeights,
  );
  const plan: IRecoveryLevelPlan = planRecoveryLevels({
    skin: mesh,
    heights: scalarHeights,
    index: scalarIndex,
    vertexFaces,
    criticals,
    stepMm: input.stepMm,
    toleranceMm: input.toleranceMm,
    maxSections: input.maxSections,
  });
  if (plan.sections > input.maxSections)
    return undecidedRecoveryFinding(
      "$input.maxSections",
      { termination: "exhausted", required: plan.sections, limit: input.maxSections, unit: "sections" },
      "Capacity for the regular stations and two cuts at every height where the shape changes.",
      "Automatic station budget exhausted",
      "Increase the section capacity or increase the station step.",
    );
  if (plan.sloped.length > 0)
    diagnostics.push(
      `${plan.sloped.length} flat steps are drawn as slopes between their neighbours, because their sections exceed the capacity`,
    );
  const cuts: ICut[] = [];
  const levels: IAutoMovieRecoveryLevel[] = [];
  for (const { heightMm, before, after, ended, groups } of plan.stations) {
    cuts.push({
      coordinateMm: heightMm,
      heightMm,
      contours: before,
      ended: ended.before,
      junctions: new Set(),
    });
    if (after === null) continue;
    // Both cuts lie in one plane; the next number keeps their order.
    const aboveMm: number = AutoMovieGeometryMath.adjacentFloat64(
      heightMm,
      true,
    );
    const junctions: Set<number> = findRecoveryLevelJunctions([
      ...before,
      ...after,
    ]);
    cuts[cuts.length - 1]!.junctions = junctions;
    cuts.push({
      coordinateMm: aboveMm,
      heightMm,
      contours: after,
      ended: ended.after,
      junctions,
      groups,
    });
    levels.push({
      coordinateMm: heightMm,
      beforeMm: heightMm,
      afterMm: aboveMm,
    });
  }
  const cache: Map<number, IExtractRecoveryMeshSectionsCacheEntry> = new Map();
  let observations: number = 0,
    spans: number = 0;
  const plannedLevels: number[] = cuts.map(
    (cut: ICut): number => cut.coordinateMm,
  );
  const requestedLevels: ICut[] =
    sectionLimit === undefined ? cuts : cuts.slice(0, sectionLimit);
  const start: AutoMovieRecoveryBudgetCallback.ICheckpointStatus = progress?.(
    "sections",
    0,
    requestedLevels.length,
  );
  if (start?.success === false) return start;
  let stopped: IAutoMovieResult.IFailure<null, IAutoMovieRecoveryError.ICancelled | IAutoMovieRecoveryError.IAdmission> | undefined;
  for (
    const { coordinateMm, heightMm, contours, ended, junctions } of
    requestedLevels
  ) {
    const plane: IAutoMoviePlaneFrame = moveRecoveryPlaneFrame(frame, heightMm);
    const observation: ReturnType<typeof observeRecoverySection> = observeRecoverySection(
      {
        coordinateMm,
        plane,
        contours: contours.map((
          contour: IRecoveryLevelContour,
        ): IAutoMovieMeshPlaneContour => ({
          closed: contour.closed,
          pts: contour.points,
          exactSourceTriangleIds: listFaces(contour),
        })),
        level: {
          faces: contours.map((
            contour: IRecoveryLevelContour,
          ): ReadonlySet<number> => contour.faces),
          breaks: contours.map(({ nodes }: IRecoveryLevelContour): number[] =>
            nodes.flatMap((node: number, i: number): number[] => (junctions.has(node) ? [i] : [])),
          ),
        },
        faceEdges,
        vertexFaces,
        // The cut already runs with the material on its left.
        orientation: (
          _plane: IAutoMoviePlaneFrame,
          contour: IAutoMovieMeshPlaneContour,
        ): number =>
          input.sourceOrientationSign *
          AutoMovieGeometryPlanarArea.measureTuples(
            contour.pts.map(
              ({ p }: IAutoMovieMeshPlaneIntersection): AutoMovieVector2Tuple =>
                projectRecoveryPlanePoint(plane, p),
            ),
          ),
        policy: input,
        onSourceLineage: observeLineage,
      },
    );
    if (!observation.success) {
      stopped = observation;
      break;
    }
    // The record names every curve of the cut, also one that ends in its plane.
    for (const [i, contour] of ended.entries()) {
      const told: AutoMovieRecoveryBudgetCallback.ICheckpointStatus = observeLineage?.(
        {
          coordinateMm,
          contourIndex: contours.length + i,
          sourceTriangleIds: listFaces(contour),
          exactSourceTriangleIds: listFaces(contour),
          publication: contour.points.length === 1
            ? { success: false, type: "degenerate" }
            : {
                success: false,
                type: "failed",
                diagnostic: "The curve ends flat at this height, before a ridge",
              },
        },
      );
      if (told?.success === false) {
        stopped = told;
        break;
      }
    }
    if (stopped !== undefined) break;
    const observed: (typeof observation)["value"] = observation.value;
    observations += observed.observations;
    spans += observed.spans;
    cache.set(coordinateMm, observed);
    const polled: AutoMovieRecoveryBudgetCallback.ICheckpointStatus = progress?.(
      "sections",
      cache.size,
      requestedLevels.length,
    );
    if (polled?.success === false) {
      stopped = polled;
      break;
    }
  }
  if (stopped !== undefined && cache.size < 2) return stopped;
  const retainedLevels: number[] = [...cache.keys()];
  const declaredEvents: IAutoMovieContourLoft64.IEvent[] = [];
  const unconsumedEvents: IAutoMovieRecoveryMeshSections["unconsumedEvents"] =
    [];
  for (const vertex of plan.unresolved) {
    const at: number = cuts.findIndex(
      (cut: ICut): boolean => cut.heightMm >= vertex.level,
    );
    const reason: string = `The faces around the vertex at ${vertex.level} mm do not form one closed fan`;
    diagnostics.push(reason);
    topologyGaps.push({
      beforeMm: cuts[at - 1]!.coordinateMm,
      afterMm: cuts[at]!.coordinateMm,
      reason,
    });
  }
  const entries: (typeof cache extends Map<number, infer T> ? T : never)[] = [
    ...cache.values(),
  ];
  const intervals: NonNullable<IAutoMovieContourLoft64["intervals"]>[number][] =
    [];
  if (stopped === undefined) {
    const polled: AutoMovieRecoveryBudgetCallback.ICheckpointStatus = progress?.(
      "slabs",
      0,
      entries.length - 1,
    );
    if (polled?.success === false) stopped = polled;
  }
  for (let i: number = 1; stopped === undefined && i < entries.length; i++) {
    const before: (typeof entries)[number] = entries[i - 1]!,
      after: (typeof entries)[number] = entries[i]!;
    const cut: ICut = cuts[i]!,
      from: ICut = cuts[i - 1]!;
    if (cut.groups !== undefined) {
      intervals.push({
        beforeMm: from.coordinateMm,
        afterMm: cut.coordinateMm,
        groups: joinLevel(
          cut.groups,
          from.contours,
          cut.contours,
          before,
          after,
        ),
      });
      const polled: AutoMovieRecoveryBudgetCallback.ICheckpointStatus = progress?.(
        "slabs",
        i,
        entries.length - 1,
      );
      if (polled?.success === false) stopped = polled;
      continue;
    }
    const defects: Set<number>[] = [...before.defects, ...after.defects];
    for (const event of plan.unresolved)
      if (event.level >= from.heightMm && event.level <= cut.heightMm)
        defects.push(new Set(vertexFaces.get(event.vertex)));
    // A cone opens above the lower cut or closes up to the upper one.
    const tips: IAutoMovieMeshCriticalVertex[] = plan.tips.filter(
      ({ level, lower }: IAutoMovieMeshCriticalVertex): boolean =>
        lower === 0
          ? level >= from.heightMm && level < cut.heightMm
          : level > from.heightMm && level <= cut.heightMm,
    );
    const observed: ReturnType<(typeof slab)["value"]> = slab.value({
      beforeMm: from.heightMm,
      afterMm: cut.heightMm,
      before: before.faces,
      after: after.faces,
      defects,
      candidates: scalarIndex.slab(from.heightMm, cut.heightMm),
      probes: [
        ...tips.map((tip: IAutoMovieMeshCriticalVertex): ReadonlySet<number> => vertexFaces.get(tip.vertex)!),
        ...plan.ridges,
      ],
    });
    if (!observed.success) {
      stopped = observed;
      break;
    }
    // Between a ridge and the flat piece before it lies only what the tolerance allows.
    const groups: typeof observed.value = observed.value.filter(
      (group: IAutoMovieRecoverySlabConnectivityGroup): boolean =>
        group.before.length + group.after.length > 0 ||
        !(group.probes ?? []).some((probe: number): boolean => probe >= tips.length),
    );
    for (const [at, tip] of tips.entries()) {
      const group: IAutoMovieRecoverySlabConnectivityGroup | undefined = groups.find(
        (candidate: IAutoMovieRecoverySlabConnectivityGroup): boolean => candidate.probes?.includes(at) ?? false,
      );
      const event: IAutoMovieContourLoft64.IEvent = {
        name: `tip.${tip.vertex}`,
        // The number next to the cut where the point lies in the cut's own plane.
        coordinateMm:
          tip.level <= from.coordinateMm
            ? AutoMovieGeometryMath.adjacentFloat64(from.coordinateMm, true)
            : tip.level >= cut.coordinateMm
              ? AutoMovieGeometryMath.adjacentFloat64(cut.coordinateMm, false)
              : tip.level,
        beforeMm: from.coordinateMm,
        afterMm: cut.coordinateMm,
        before: [...(group?.before ?? [])],
        after: [...(group?.after ?? [])],
        kind: tip.lower === 0 ? "minimum" : "maximum",
        regular: true,
        terminal: tip.p,
      };
      if (
        group?.supported === true &&
        event.before.length + event.after.length === 1
      )
        declaredEvents.push(event);
      else
        unconsumedEvents.push({
          event,
          reason: group?.reason ?? "The point closes no single curve",
        });
    }
    intervals.push({
      beforeMm: from.coordinateMm,
      afterMm: cut.coordinateMm,
      groups: groups.map(
        (
          { probes: _probes, ...group }: IAutoMovieRecoverySlabConnectivityGroup
        ) => group,
      ),
    });
    const polled: AutoMovieRecoveryBudgetCallback.ICheckpointStatus = progress?.(
      "slabs",
      i,
      entries.length - 1,
    );
    if (polled?.success === false) stopped = polled;
  }
  const policy: IAutoMovieRecoveryMeshSections["policy"] =
    createRecoveryObservationPolicy(input);
  const coverage: IAutoMovieRecoveryMeshSections["coverage"] =
    sectionLimit === undefined && stopped === undefined
      ? undefined
      : {
          complete: false,
          plannedSections: plannedLevels.length,
          retainedSections: retainedLevels.length,
          sourceRangeMm: [low, high],
          observedStationRangeMm: [
            retainedLevels[0]!,
            retainedLevels[retainedLevels.length - 1]!,
          ],
          unobservedStationRangeMm:
            retainedLevels.length < plannedLevels.length
              ? [
                  plannedLevels[retainedLevels.length]!,
                  plannedLevels[plannedLevels.length - 1]!,
                ]
              : null,
          missingSourceRangeMm:
            retainedLevels[retainedLevels.length - 1]! < high
              ? [
                  Math.max(low, retainedLevels[retainedLevels.length - 1]!),
                  high,
                ]
              : null,
        };
  if (coverage)
    diagnostics.push(
      "Incomplete computational station-prefix checkpoint: all unobserved source ranges remain missing; no terminal closure is authorized",
    );
  const value: IAutoMovieRecoveryMeshSections = {
    loft: {
      sections: entries.map(
        (s: (typeof entries)[number]): IAutoMovieContourLoft64.ISection =>
          s.section,
      ),
      events: declaredEvents,
      intervals,
      chordToleranceMm: input.chordToleranceMm,
    },
    reports: entries.map(
      (
        s: (typeof entries)[number],
      ): IAutoMovieRecoveryMeshSections["reports"][number] => s.report,
    ),
    diagnostics,
    topologyGaps,
    levels: levels.filter(({ afterMm }: IAutoMovieRecoveryLevel): boolean => cache.has(afterMm)),
    unconsumedEvents,
    policy,
    summary: {
      observations,
      spans,
      sections: cache.size,
      events: plan.tips.length + levels.length,
      aliases: input.exactCoordinateAliases
        ? vertices.length - aliases.size
        : 0,
    },
    ...(coverage ? { coverage } : {}),
  };
  if (stopped !== undefined)
    return { ...stopped, value, errors: [...selection.findings, ...stopped.errors] };
  return selection.findings.length === 0
    ? { success: true, value }
    : { success: false, value, errors: selection.findings };
}

/** Name the curves of both cuts of a height that belong to one piece of it. */
function joinLevel(
  groups: readonly IRecoveryLevelGroup[],
  below: readonly IRecoveryLevelContour[],
  above: readonly IRecoveryLevelContour[],
  before: IExtractRecoveryMeshSectionsCacheEntry,
  after: IExtractRecoveryMeshSectionsCacheEntry,
): IAutoMovieContourLoft64.IInterval["groups"] {
  return groups.map((
    group: IRecoveryLevelGroup
  ): IAutoMovieContourLoft64.IInterval["groups"][number] => {
    // A curve without a loop was left out by the section observer, with its reason.
    const lower: number[] = group.below.map((i: number): number => before.faces.findIndex(shares(below[i]!)));
    const upper: number[] = group.above.map((i: number): number => after.faces.findIndex(shares(above[i]!)));
    const missing: boolean = [...lower, ...upper].some((i: number): boolean => i < 0);
    return {
      before: lower.filter((i: number): boolean => i >= 0),
      after: upper.filter((i: number): boolean => i >= 0),
      supported: !missing,
      reason: missing ? "A source curve at this height is open or has no fit" : null,
    };
  });
}

function listFaces({ below, faces }: IRecoveryLevelContour): number[] {
  return [...(below ?? faces)].sort((a: number, b: number): number => a - b);
}

/** Find the published copy of a curve by its faces, of which two curves of one cut share none. */
function shares(
  contour: IRecoveryLevelContour
): (
  faces: ReadonlySet<number>
) => boolean {
  const [face]: Set<number> = contour.faces;
  return (faces: ReadonlySet<number>): boolean => faces.has(face!);
}

interface ICut {
  /** The number of the section, unique also where two cuts share a height. */
  coordinateMm: number;
  heightMm: number;
  contours: readonly IRecoveryLevelContour[];
  ended: readonly IRecoveryLevelContour[];
  junctions: ReadonlySet<number>;
  /** How the curves of the cut before and of this one hang together at one height. */
  groups?: readonly IRecoveryLevelGroup[];
}

interface IExtractRecoveryMeshSectionsCacheEntry {
  section: IAutoMovieContourLoft64.ISection;
  report: IAutoMovieRecoveryMeshSections["reports"][number];
  supports: Set<number>[];
  faces: Set<number>[];
  defects: Set<number>[];
}
