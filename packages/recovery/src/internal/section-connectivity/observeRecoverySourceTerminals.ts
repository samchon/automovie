import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  AutoMovieRecoveryBudgetCallback,
  IAutoMovieMeshCriticalVertex,
  IAutoMovieRecoveryCriticalBracketsPreparation,
  IAutoMovieRecoveryError,
  IAutoMovieRecoveryMeshSections,
  IAutoMovieRecoverySlabConnectivityGroup,
  IAutoMovieRecoverySourceTerminal,
  IAutoMovieRecoverySourceTerminalsObservation,
  IAutoMovieResult,
} from "@automovie/interface";

import {
  findRecoveryCriticalVertices,
} from "../mesh-measurement/findRecoveryCriticalVertices";
import { readRecoveryMeshEdge } from "../mesh-topology/readRecoveryMeshEdge";
import { refuseRecoveryAdmission } from "../operation-results/refuseRecoveryAdmission";
import { prepareRecoveryCriticalBrackets } from "./prepareRecoveryCriticalBrackets";
import { prepareRecoverySlabGraph } from "./prepareRecoverySlabGraph";

/**
 * Follow the source from each closed loop toward higher or lower heights, and
 * observe where it ends and which critical vertices it passes.
 */
export function observeRecoverySourceTerminals(
  input: IAutoMovieRecoverySourceTerminalsObservation.IInput,
): IAutoMovieResult<IAutoMovieRecoverySourceTerminal[], IAutoMovieRecoveryError.ICancelled | IAutoMovieRecoveryError.IAdmission, IAutoMovieRecoverySourceTerminal[] | null> {
  if (!input.seeds.length) return { success: true, value: [] };
  const { prepared, heights }: typeof input = input;
  function rises(seed: Pick<IAutoMovieRecoverySourceTerminalsObservation.IInputSeed, "direction">): boolean {
    return seed.direction !== "decreasing";
  }
  const uniqueHeights: number[] = [...new Set(heights)].sort(
    (a: number, b: number): number => a - b,
  );
  const low: number = uniqueHeights[0]!,
    high: number = uniqueHeights[uniqueHeights.length - 1]!;
  if (high <= low)
    return refuseRecoveryAdmission("$input.heights", { low, high },
      "Positive source extent along the terminal observation axis.",
      "Terminal observation needs a source projection range", "Use an axis with distinct source heights.");
  // The largest finite value has no finite successor to bound the half-space.
  if (input.seeds.some((seed): boolean => (rises(seed) ? high : -low) === Number.MAX_VALUE))
    return refuseRecoveryAdmission("$input.heights", { low, high }, "A source end with a representable bound beyond it.",
      "Source end has no half-space bound beyond it", "Work in the registered millimetre frame within the available range.");
  const events: IAutoMovieMeshCriticalVertex[] = findRecoveryCriticalVertices(
    prepared.mesh,
    input.axis,
    heights,
  );
  const graph: ReturnType<typeof prepareRecoverySlabGraph> =
    prepareRecoverySlabGraph({
      triangles: prepared.mesh.triangles,
      canon: prepared.canon,
      heights,
    });
  if (!graph.success) return graph;
  const results: IAutoMovieRecoverySourceTerminal[] = [];
  for (const seed of input.seeds) {
    const rising: boolean = rises(seed);
    function beyond(height: number): boolean {
      return rising ? height > seed.coordinateMm : height < seed.coordinateMm;
    }
    const polled: AutoMovieRecoveryBudgetCallback.ICheckpointStatus = input.checkpoint?.();
    if (polled?.success === false)
      return { ...polled, value: results.length === 0 ? null : results };
    const record: IAutoMovieRecoverySourceTerminal = {
      seed: {
        coordinateMm: seed.coordinateMm,
        loopIndex: seed.loopIndex,
        curveName: seed.curveName,
        ...(seed.direction === undefined ? {} : { direction: seed.direction }),
      },
      singleTipQualified: false,
      extremum: null,
      events: [],
      coordinatesMm: [],
      diagnostics: [],
    };
    results.push(record);
    if (!beyond(rising ? high : low)) {
      record.diagnostics.push(
        "Seed has no source projection strictly beyond its plane",
      );
      continue;
    }
    const vertices: number[] = [];
    const probes: ReadonlySet<number>[] = [];
    for (const [vertex, faces] of prepared.vertexFaces)
      if (beyond(heights[vertex]!)) {
        vertices.push(vertex);
        probes.push(faces);
      }
    const observed: ReturnType<(typeof graph)["value"]> = graph.value({
      ...(rising
        ? { beforeMm: seed.coordinateMm, afterMm: AutoMovieGeometryMath.adjacentFloat64(high, true), before: [seed.faces], after: [] }
        : { beforeMm: AutoMovieGeometryMath.adjacentFloat64(low, false), afterMm: seed.coordinateMm, before: [], after: [seed.faces] }),
      defects: [],
      probes,
    });
    if (!observed.success)
      return { ...observed, value: results.length > 1 ? results.slice(0, -1) : null };
    const incident: IAutoMovieRecoverySlabConnectivityGroup[] = observed.value.filter(
      (group: IAutoMovieRecoverySlabConnectivityGroup): boolean =>
        (rising ? group.before : group.after).includes(0),
    );
    if (incident.length !== 1 || !incident[0]!.supported) {
      record.diagnostics.push(
        "Seed has no unique supported clipped distal source component",
        ...incident.flatMap(
          (group: IAutoMovieRecoverySlabConnectivityGroup): string[] =>
            group.reason ? [group.reason] : [],
        ),
      );
      continue;
    }
    const component: Set<number> = new Set(
      (incident[0]!.probes ?? []).map((i: number): number => vertices[i]!),
    );
    if (!component.size) {
      record.diagnostics.push(
        "Seeded distal component has no strictly distal source vertices",
      );
      continue;
    }
    let end: number = seed.coordinateMm;
    for (const vertex of component)
      end = rising ? Math.max(end, heights[vertex]!) : Math.min(end, heights[vertex]!);
    const ends: number[] = [...component].filter(
      (vertex: number): boolean => heights[vertex] === end,
    );
    record.extremum = {
      coordinateMm: end,
      pointsMm: ends.map((vertex: number): [number, number, number] => [
        ...prepared.mesh.vertices[vertex]!,
      ]),
    };
    let boundaryEdges: number = 0;
    for (const [key, faces] of prepared.faceEdges) {
      if (
        readRecoveryMeshEdge(key).some(
          (vertex: number): boolean =>
            component.has(vertex) && beyond(heights[vertex]!),
        ) &&
        faces.size !== 2
      )
        boundaryEdges++;
    }
    if (boundaryEdges)
      record.diagnostics.push(
        `Distal source component has ${boundaryEdges} boundary or nonmanifold original edges`,
      );
    const selected: IAutoMovieMeshCriticalVertex[] = events.filter(
      (event: IAutoMovieMeshCriticalVertex[][number]): boolean =>
        component.has(event.vertex),
    );
    const levels: Set<number> = new Set();
    const gaps: IAutoMovieRecoveryMeshSections["topologyGaps"] = [];
    const bracketed: IAutoMovieRecoveryCriticalBracketsPreparation.IResult =
      prepareRecoveryCriticalBrackets(
        selected,
        uniqueHeights,
        high - low,
        levels,
        record.diagnostics,
        gaps,
      );
    for (let i: number = 0; i < selected.length; i++) {
      const event: (typeof selected)[number] = selected[i]!;
      const bracket: (typeof bracketed.bracketed)[number] | undefined =
        bracketed.bracketed.find(
          (candidate: (typeof bracketed.bracketed)[number]): boolean =>
            candidate.event === event,
        );
      const regular: boolean =
        !bracketed.unsupportedVertices.has(event.vertex) &&
        event.manifold &&
        !event.flat &&
        ((event.lower === 0 && event.upper === 1) ||
          (event.lower === 1 && event.upper === 0) ||
          (event.lower === 2 && event.upper === 2));
      record.events.push({
        name: `source-critical.${i}`,
        coordinateMm: event.level,
        pointMm: [...event.p],
        lowerComponents: event.lower,
        upperComponents: event.upper,
        manifold: event.manifold,
        flat: event.flat,
        regular,
        beforeMm: bracket?.before ?? null,
        afterMm: bracket?.after ?? null,
      });
      levels.add(event.level);
    }
    record.coordinatesMm = [...levels]
      .filter(beyond)
      .sort((a: number, b: number): number => a - b);
    const terminal:
      | IAutoMovieRecoverySourceTerminal["events"][number]
      | undefined = record.events.find(
      (event: IAutoMovieRecoverySourceTerminal["events"][number]): boolean =>
        event.coordinateMm === end &&
        event.lowerComponents === (rising ? 1 : 0) &&
        event.upperComponents === (rising ? 0 : 1) &&
        event.regular,
    );
    record.singleTipQualified =
      boundaryEdges === 0 &&
      ends.length === 1 &&
      record.events.length === 1 &&
      terminal !== undefined;
    if (!record.singleTipQualified)
      record.diagnostics.push(
        "A single point cap is not qualified: preserve the observed extrema, branches, plateaus and unresolved source links",
      );
  }
  return { success: true, value: results };
}
