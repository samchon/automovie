import {
  AutoMovieGeometryMath,
  AutoMovieGeometryPlanarArea,
} from "@automovie/geometry";
import type {
  AutoMovieVector2Tuple,
  IAutoMovieContourLoft64,
  IAutoMoviePlaneFrame,
  IAutoMovieResult,
} from "@automovie/interface";
import type {
  AutoMovieRecoveryBudgetCallback,
  IAutoMovieMeshCriticalVertex,
  IAutoMovieMeshPlaneContour,
  IAutoMovieRecoveryError,
  IAutoMovieRecoveryInput,
  IAutoMovieRecoveryLevel,
  IAutoMovieRecoveryMeshIncidencePreparation,
  IAutoMovieRecoveryMeshSections,
  IAutoMovieRecoveryScalarIndex,
  IAutoMovieRecoverySectionObservation,
  IAutoMovieRecoverySlabConnectivityGroup,
  IAutoMovieRecoverySourceLineage,
} from "../contracts";

import {
  prepareRecoveryMeshIncidence,
} from "../chart-topology/prepareRecoveryMeshIncidence";
import type { IRecoveryLevelContour } from "../level-sections/IRecoveryLevelContour";
import type { IRecoveryLevelGroup } from "../level-sections/IRecoveryLevelGroup";
import type { IRecoveryLevelPlan } from "../level-sections/IRecoveryLevelPlan";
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
import { settleRecoverySettings } from "../operation-settings/settleRecoverySettings";
import { tellRecoverySettings } from "../operation-settings/tellRecoverySettings";
import { createRecoveryScalarIndex } from "../scalar-intervals/createRecoveryScalarIndex";
import { observeRecoverySection } from "./observeRecoverySection";
import { prepareRecoverySlabEvents } from "./prepareRecoverySlabEvents";
import { prepareRecoverySlabGraph } from "./prepareRecoverySlabGraph";

/**
 * Extract cubic contour observations from a registered source mesh in
 * millimetres.
 *
 * The mesh is cut at the caller's step, at every height where its shape changes
 * and at the foot of every cone. A height of change has two cuts, one from each
 * side, and is listed in `levels`; only pieces of its plane lie between them. An
 * open mesh is cut in open curves as well, which the reports hold, and the
 * levels hold its border where that lies in their planes.
 *
 * A triangle that names a missing vertex is left out with a finding. A limit
 * without a meaning is assumed and named.
 */
export function extractRecoveryMeshSections(
  given: IAutoMovieRecoveryInput,
  progress?: AutoMovieRecoveryBudgetCallback.Progress,
  sectionLimit?: number,
  onSourceLineage?: (
    observation: IAutoMovieRecoverySourceLineage,
  ) => AutoMovieRecoveryBudgetCallback.ICheckpointStatus,
): ReturnType<typeof extract> {
  const found: IAutoMovieRecoveryError.IAdmission[] = [];
  const input: IAutoMovieRecoveryInput = settleRecoverySettings(
    given,
    "$input",
    [
      "stepMm",
      "toleranceMm",
      "chordToleranceMm",
      "maxSections",
      "maxSpans",
      "cornerDegrees",
    ],
    found,
  );
  // A checkpoint holds two stations, since one spans no body.
  const limit: { sectionLimit?: number } = settleRecoverySettings(
    { sectionLimit },
    "$input",
    ["sectionLimit"],
    found,
    { sectionLimit: { least: 2, assumed: null } },
  );
  return tellRecoverySettings(
    extract(input, progress, limit.sectionLimit, onSourceLineage),
    found,
  );
}

/** Extract under limits that all have a meaning. */
function extract(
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
  const policy: IAutoMovieRecoveryMeshSections["policy"] =
    createRecoveryObservationPolicy(input);
  const registered: ReturnType<typeof createRecoveryPlaneFrame> = createRecoveryPlaneFrame(
    [0, 0, 0],
    policy.axis,
    policy.reference,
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
  const levelByAfterMm: Map<number, IAutoMovieRecoveryLevel> = new Map();
  for (
    const { heightMm, before, after, ended, borders, junctions, groups } of
    plan.stations
  ) {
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
    cuts[cuts.length - 1]!.junctions = junctions;
    cuts.push({
      coordinateMm: aboveMm,
      heightMm,
      contours: after,
      ended: ended.after,
      junctions,
      level: { groups, borders },
    });
    const levelEntry: IAutoMovieRecoveryLevel = {
      coordinateMm: heightMm,
      beforeMm: heightMm,
      afterMm: aboveMm,
    };
    levels.push(levelEntry);
    levelByAfterMm.set(aboveMm, levelEntry);
  }
  const cache: Map<number, IExtractRecoveryMeshSectionsCacheEntry> = new Map();
  let observations: number = 0,
    spans: number = 0;
  const requestedLevels: ICut[] =
    sectionLimit === undefined ? cuts : cuts.slice(0, sectionLimit);
  // A collision invalidates the requested plan before any observation.
  // A caller requesting a prefix has not requested stations beyond it.
  for (let i: number = 1; i < requestedLevels.length; ++i) {
    const previousMm: number = requestedLevels[i - 1]!.coordinateMm;
    const coordinateMm: number = requestedLevels[i]!.coordinateMm;
    if (coordinateMm <= previousMm)
      return refuseRecoveryAdmission("$input.stepMm", { previousMm, coordinateMm },
        "Strictly increasing representable station coordinates.",
        "Section stations have no representable strict ordering",
        "Change the station step or sweep axis so adjacent stations remain distinct.");
  }
  const start: AutoMovieRecoveryBudgetCallback.ICheckpointStatus = progress?.(
    "sections",
    0,
    requestedLevels.length,
  );
  if (start?.success === false) return start;
  let stopped: IAutoMovieResult.IFailure<null, IAutoMovieRecoveryError.ICancelled | IAutoMovieRecoveryError.IAdmission> | undefined;
  function observe(
    { coordinateMm, heightMm, junctions }: ICut,
    contours: readonly IRecoveryLevelContour[],
    patch: Pick<IAutoMovieRecoverySectionObservation.IInput, "name" | "onSourceLineage">,
  ): ReturnType<typeof observeRecoverySection> {
    const plane: IAutoMoviePlaneFrame = moveRecoveryPlaneFrame(frame, heightMm);
    return observeRecoverySection({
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
      // The cut already runs with the material on its left. Project without
      // duplicating the frame across contours of the same plane.
      orientation: (
        activePlane: IAutoMoviePlaneFrame,
        contour: IAutoMovieMeshPlaneContour,
      ): number => {
        const pts = contour.pts;
        const projected: AutoMovieVector2Tuple[] = new Array<AutoMovieVector2Tuple>(pts.length);
        for (let k: number = 0; k < pts.length; k++)
          projected[k] = projectRecoveryPlanePoint(activePlane, pts[k]!.p);
        return policy.sourceOrientationSign *
          AutoMovieGeometryPlanarArea.measureTuples(projected);
      },
      policy: input,
      ...patch,
    });
  }
  /** Fit one border line in the same way as the curves that may follow it. */
  function fitBorder(
    cut: ICut,
    border: IRecoveryLevelContour,
    name: string,
  ): IAutoMovieContourLoft64.ISectionLoop | null {
    const fitted: ReturnType<typeof observeRecoverySection> = observe(
      cut,
      [border],
      { name },
    );
    if (!fitted.success) return null;
    const [arc]: IAutoMovieRecoveryMeshSections["reports"][number]["open"] = fitted.value.report.open;
    return arc === undefined
      ? (fitted.value.section.loops[0] ?? null)
      : { curve: arc.curve, winding: policy.sourceOrientationSign };
  }
  for (const requested of requestedLevels) {
    const { coordinateMm, contours, ended }: ICut = requested;
    const observation: ReturnType<typeof observeRecoverySection> = observe(
      requested,
      contours,
      {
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
  const events = prepareRecoverySlabEvents(cuts, plan);
  for (const { vertex, at } of events.gaps) {
    const reason: string = `The faces around the vertex at ${vertex.level} mm form neither a closed nor an open fan`;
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
    if (cut.level !== undefined) {
      const { groups, borders }: NonNullable<ICut["level"]> = cut.level;
      const joined: ILevelGroup[] = joinLevel(
        groups,
        from.contours,
        cut.contours,
        before,
        after,
        borders.map(
          (
            border: IRecoveryLevelContour,
            k: number
          ): IAutoMovieContourLoft64.ISectionLoop | null =>
            fitBorder(cut, border, `border.${k}`),
        ),
      );
      intervals.push({
        beforeMm: from.coordinateMm,
        afterMm: cut.coordinateMm,
        groups: joined.map(({ group }: ILevelGroup) => group),
      });
      if (
        joined.some(({ piece }: ILevelGroup): boolean => piece.before.length + piece.after.length + piece.borders.length > 0)
      )
        levelByAfterMm.get(cut.coordinateMm)!.pieces =
          joined.map(({ piece }: ILevelGroup): IAutoMovieRecoveryLevel.IPiece => piece);
      const polled: AutoMovieRecoveryBudgetCallback.ICheckpointStatus = progress?.(
        "slabs",
        i,
        entries.length - 1,
      );
      if (polled?.success === false) stopped = polled;
      continue;
    }
    const defects: Set<number>[] = [...before.defects, ...after.defects];
    const { unresolved, tips } = events.read(i);
    for (const event of unresolved)
      defects.push(new Set(vertexFaces.get(event.vertex)));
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
  const coverage: IAutoMovieRecoveryMeshSections["coverage"] =
    sectionLimit === undefined && stopped === undefined
      ? undefined
      : {
          plannedSections: cuts.length,
          retainedSections: retainedLevels.length,
          sourceRangeMm: [low, high],
          observedStationRangeMm: [
            retainedLevels[0]!,
            retainedLevels[retainedLevels.length - 1]!,
          ],
          unobservedStationRangeMm:
            retainedLevels.length < cuts.length
              ? [
                  cuts[retainedLevels.length]!.coordinateMm,
                  cuts[cuts.length - 1]!.coordinateMm,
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
  borders: readonly (IAutoMovieContourLoft64.ISectionLoop | null)[],
): ILevelGroup[] {
  return groups.map((group: IRecoveryLevelGroup): ILevelGroup => {
    let missing: boolean = false;
    // A curve without a fit was left out by the section observer, with its reason.
    function find(
      places: readonly number[],
      contours: readonly IRecoveryLevelContour[],
      closed: boolean,
      fitted: readonly ReadonlySet<number>[],
    ): number[] {
      const found: number[] = places
        .filter((i: number): boolean => contours[i]!.closed === closed)
        .map((i: number): number => fitted.findIndex(shares(contours[i]!)));
      missing ||= found.includes(-1);
      return found.filter((i: number): boolean => i >= 0);
    }
    const lines: (IAutoMovieContourLoft64.ISectionLoop | null)[] = group.borders.map(
      (i: number): IAutoMovieContourLoft64.ISectionLoop | null => borders[i]!,
    );
    missing ||= lines.includes(null);
    const piece: IAutoMovieRecoveryLevel.IPiece = {
      before: find(group.below, below, false, before.open),
      after: find(group.above, above, false, after.open),
      continues: group.kind === "pass",
      borders: lines.filter((
        line
      ): line is IAutoMovieContourLoft64.ISectionLoop => line !== null),
    };
    const lower: number[] = find(group.below, below, true, before.faces),
      upper: number[] = find(group.above, above, true, after.faces);
    return {
      piece,
      group: {
        before: lower,
        after: upper,
        supported: !missing,
        reason: missing ? "A source curve at this height has no fit" : null,
      },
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
  level?: { groups: readonly IRecoveryLevelGroup[]; borders: readonly IRecoveryLevelContour[] };
}

interface ILevelGroup {
  group: IAutoMovieContourLoft64.IIncidenceGroup;
  piece: IAutoMovieRecoveryLevel.IPiece;
}

interface IExtractRecoveryMeshSectionsCacheEntry {
  section: IAutoMovieContourLoft64.ISection;
  report: IAutoMovieRecoveryMeshSections["reports"][number];
  supports: Set<number>[];
  faces: Set<number>[];
  open: Set<number>[];
  defects: Set<number>[];
}
