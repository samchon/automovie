import {
  AutoMovieEngineCurve,
  AutoMovieEngineCurveGrid64,
} from "@automovie/engine";
import type {
  AutoMovieCubicBezierControls3,
  IAutoMovieCubicBezierCurve64,
  IAutoMovieCurveGrid64,
  IAutoMoviePolylineFit,
  IAutoMovieRecoveryAnalyticRealization,
  IAutoMovieRecoveryLocalContinuationPreparation,
  IAutoMovieRecoveryMeshSections,
  IAutoMovieRecoveryOpenArcAddress,
  IAutoMovieRecoveryOpenContinuation,
  IAutoMovieRecoveryOpenContinuationEdge,
  IAutoMovieRecoveryOpenReconstruction,
  IAutoMovieRecoveryOpenRunDescription,
  IAutoMovieRecoveryReconstruction,
} from "@automovie/interface";

import { reconstructRecovery } from "../internal/artifact-reconstruction/reconstructRecovery";

/** Describes and reconstructs open runs from saved section authority. */
export namespace AutoMovieRecoveryOpenRun {
  /**
   * Reports the saved curve names and fitting quality for an addressed run.
   *
   * Each address identifies a saved section and its open arc. The result
   * follows the address order and gives span count, missed targets and the
   * largest millimetre estimate when all fits have qualified estimates.
   * Negative estimates preserve the missing qualification as a diagnostic.
   */
  export function describeOpenRun(
    bundle: IAutoMovieRecoveryMeshSections,
    nodes: IAutoMovieRecoveryOpenRunDescription.INodes,
  ): IAutoMovieRecoveryOpenRunDescription.IResult {
    const curves: string[] = [];
    const diagnostics: string[] = [];
    let fitTargetMisses: number = 0;
    let unqualifiedFitMetadata: number = 0;
    let fitPolylineUpperEstimateMaximumMm: number | null = 0;
    let sourceSpans: number = 0;
    for (const node of nodes) {
      const observed: IAutoMoviePolylineFit =
        bundle.reports[node.section]!.open[node.arc]!;
      curves.push(observed.curve.name);
      sourceSpans += observed.curve.spans.length;
      if (observed.toleranceMet === false) fitTargetMisses++;
      const estimate: number = observed.polylineUpperEstimateMm;
      if (estimate < 0) {
        unqualifiedFitMetadata++;
        diagnostics.push(
          `Open path ${node.section}:${node.arc} fit qualification metadata is unavailable`,
        );
      }
      fitPolylineUpperEstimateMaximumMm =
        fitPolylineUpperEstimateMaximumMm !== null && estimate >= 0
          ? Math.max(fitPolylineUpperEstimateMaximumMm, estimate)
          : null;
    }
    return {
      curves,
      diagnostics,
      fitTargetMisses,
      unqualifiedFitMetadata,
      fitPolylineUpperEstimateMaximumMm,
      sourceSpans,
    };
  }

  /**
   * Prepares ordinary continuation maps after applying analytic ownership.
   *
   * The sidecar must address every adjacent saved station and each open arc.
   * Both endpoints, direction flags and orientation rows refer to the saved
   * section order. Analytic claims remove the corresponding ordinary pairs and
   * unresolved groups only after incidence admission. Incomplete, overlapping
   * or invalid incidence throws.
   */
  export function prepareLocalContinuation(
    bundle: IAutoMovieRecoveryMeshSections,
    graph: IAutoMovieRecoveryOpenContinuation,
    analytic?: IAutoMovieRecoveryAnalyticRealization,
  ): IAutoMovieRecoveryLocalContinuationPreparation.IResult {
    if (
      graph.intervals.length !== bundle.reports.length - 1 ||
      graph.orientations.length !== bundle.reports.length ||
      graph.resolutionMm <= 0 ||
      graph.maxVerticesPerRun < 4
    )
      throw new Error(
        "A complete source-free open-continuation sidecar is required",
      );
    function key(n: IAutoMovieRecoveryOpenArcAddress): string {
      return `${n.section}:${n.arc}`;
    }
    const outgoing: Map<string, IAutoMovieRecoveryOpenContinuationEdge> =
        new Map(),
      incoming: Map<string, IAutoMovieRecoveryOpenContinuationEdge> = new Map();
    let pairs: number = 0,
      unsupportedGroups: number = 0,
      unsupportedGroupsWithOpenArcs: number = 0;
    function address(section: number, arc: number): void {
      if (arc < 0 || arc >= bundle.reports[section]!.open.length)
        throw new Error(
          "Open curve address does not match saved coefficient authority",
        );
    }
    for (let i: number = 0; i < graph.intervals.length; i++) {
      const interval: IAutoMovieRecoveryOpenContinuation["intervals"][number] =
        graph.intervals[i]!;
      if (
        interval.beforeSection !== i ||
        interval.afterSection !== i + 1 ||
        graph.orientations[i]?.length !== bundle.reports[i]!.open.length
      )
        throw new Error(
          "Open continuation must address every adjacent saved section exactly",
        );
      const seen: [Set<number>, Set<number>] = [new Set(), new Set()];
      function claim(side: 0 | 1, arc: number): void {
        address(i + side, arc);
        if (seen[side].has(arc))
          throw new Error("Open adjacency records overlap");
        seen[side].add(arc);
      }
      for (const [pairOrdinal, pair] of interval.pairs.entries()) {
        claim(0, pair.before);
        claim(1, pair.after);
        if (analytic?.openPairs.has(`${i}:${pairOrdinal}`)) continue;
        const edge: IAutoMovieRecoveryOpenContinuationEdge = {
          before: { section: i, arc: pair.before },
          after: { section: i + 1, arc: pair.after },
          reverse: pair.reverseAfter,
          pairOrdinal,
        };
        if (outgoing.has(key(edge.before)) || incoming.has(key(edge.after)))
          throw new Error(
            "Ordinary open continuation has multiple incident strips",
          );
        outgoing.set(key(edge.before), edge);
        incoming.set(key(edge.after), edge);
        pairs++;
      }
      for (const [groupOrdinal, group] of interval.unresolved.entries()) {
        for (const arc of group.before) claim(0, arc);
        for (const arc of group.after) claim(1, arc);
        if (analytic?.openUnresolved.has(`${i}:${groupOrdinal}`)) continue;
        unsupportedGroups++;
        if (group.before.length || group.after.length)
          unsupportedGroupsWithOpenArcs++;
      }
      if (
        seen[0].size !== bundle.reports[i]!.open.length ||
        seen[1].size !== bundle.reports[i + 1]!.open.length
      )
        throw new Error(
          "Open adjacency omits a saved arc rather than reporting its local uncertainty",
        );
    }
    if (graph.orientations.at(-1)?.length !== bundle.reports.at(-1)!.open.length)
      throw new Error("Orientation witnesses must align with saved arcs");
    return {
      key,
      outgoing,
      incoming,
      pairs,
      unsupportedGroups,
      unsupportedGroupsWithOpenArcs,
    };
  }

  /**
   * Reconstructs source-free open surfaces in metres from saved cubics.
   *
   * Supply complete adjacent incidence, finite positive sampling spacing in
   * millimetres and a safe-integer vertex budget of at least four per run. Each
   * run uses a shared normalized path phase and axial station chart.
   * Generation errors for a valid run remain in its report. Malformed
   * continuation admission throws before reconstruction starts.
   */
  export function reconstructOpen(
    bundle: IAutoMovieRecoveryMeshSections,
    graph: IAutoMovieRecoveryOpenContinuation,
  ): IAutoMovieRecoveryOpenReconstruction.IResult {
    const {
      key,
      incoming,
      outgoing,
      pairs,
      unsupportedGroups,
    }: IAutoMovieRecoveryLocalContinuationPreparation.IResult =
      AutoMovieRecoveryOpenRun.prepareLocalContinuation(bundle, graph);
    const base: IAutoMovieRecoveryReconstruction = reconstructRecovery(bundle);
    const construction: IAutoMovieRecoveryOpenReconstruction.IResult["construction"] =
      [...base.construction];
    const diagnostics: string[] = [
      ...base.diagnostics,
      ...graph.diagnostics,
      "Closed-only unresolved records are preserved independently; open continuation can supply additional surfaces for those previously unrepresented observations.",
      "Open surfaces use one normalized phase chart and station PCHIP per maximal run; neither source injectivity nor global path C1/G1 or surface error is certified.",
    ];
    const openReports: IAutoMovieRecoveryOpenReconstruction.IResult["openReports"] =
      { runs: [], pairs, unsupportedGroups, generatedRuns: 0 };
    for (const edge of outgoing.values()) {
      if (incoming.has(key(edge.before))) continue;
      const nodes: IAutoMovieRecoveryOpenArcAddress[] = [edge.before];
      const reversals: boolean[] = [
        graph.orientations[edge.before.section]![edge.before.arc] === -1,
      ];
      let current: IAutoMovieRecoveryOpenContinuationEdge | undefined = edge;
      while (current) {
        const previousReversal: boolean = reversals.at(-1)!;
        nodes.push(current.after);
        reversals.push(previousReversal !== current.reverse);
        current = outgoing.get(key(current.after));
      }
      const id: string = `recovery.open.${key(nodes[0]!)}`;
      const metadata: IAutoMovieRecoveryOpenRunDescription.IResult =
        AutoMovieRecoveryOpenRun.describeOpenRun(bundle, nodes);
      diagnostics.push(
        ...metadata.diagnostics.map(
          (message: string): string => `${id}: ${message}`,
        ),
      );
      const record: (typeof openReports.runs)[number] = {
        id,
        firstSection: nodes[0]!.section,
        lastSection: nodes.at(-1)!.section,
        curves: metadata.curves,
        generated: false,
        reason: null,
        vertices: 0,
        triangles: 0,
        omittedZeroAreaTriangles: 0,
        unresolvedVertexNormals: 0,
        isolatedVertices: 0,
        overflowedNormalSums: 0,
      };
      try {
        const paths: IAutoMovieCubicBezierCurve64[] = nodes.map(
          (
            n: IAutoMovieRecoveryOpenArcAddress,
            i: number,
          ): IAutoMovieCubicBezierCurve64 =>
            AutoMovieRecoveryOpenRun.normalizePath(
              bundle.reports[n.section]!.open[n.arc]!.curve,
              reversals[i]!,
            ),
        );
        const guides: Set<number> = new Set([0, 1]);
        for (const path of paths) {
          let phase: number = 0;
          for (const width of path.phaseIntervals) {
            phase += width;
            guides.add(phase);
          }
        }
        const grid: IAutoMovieCurveGrid64.IResult =
          AutoMovieEngineCurveGrid64.tessellate({
            name: id,
            topologyDomain: id,
            stations: nodes.map(
              (n: IAutoMovieRecoveryOpenArcAddress): number =>
                bundle.loft.sections[n.section]!.coordinateMm,
            ),
            paths,
            resolutionMm: graph.resolutionMm,
            guides: [...guides].sort((a: number, b: number): number => a - b),
            maxVertices: graph.maxVerticesPerRun,
          });
        base.model.parts.push({
          id,
          name: null,
          geometry: { type: "mesh", mesh: grid.mesh },
          material: null,
          attachedBone: null,
          transform: null,
        });
        for (const line of grid.construction.lines) construction.push(line);
        record.generated = true;
        record.vertices = grid.counts.vertices;
        record.triangles = grid.counts.triangles;
        record.omittedZeroAreaTriangles = grid.counts.omittedZeroAreaTriangles;
        openReports.generatedRuns++;
        record.unresolvedVertexNormals = grid.counts.unresolvedVertexNormals;
        record.isolatedVertices = grid.counts.isolatedVertices;
        record.overflowedNormalSums = grid.counts.overflowedNormalSums;
        if (record.unresolvedVertexNormals)
          diagnostics.push(
            `${id}: ${record.unresolvedVertexNormals} vertex normals remain unqualified, including ${record.isolatedVertices} isolated vertices and ${record.overflowedNormalSums} overflowed normal sums; geometry remains displayed`,
          );
        for (let i: number = 0; i < nodes.length; i++) {
          const n: IAutoMovieRecoveryOpenArcAddress = nodes[i]!,
            sign: 1 | -1 | null = graph.orientations[n.section]![n.arc]!;
          if (sign === null || sign < 0 !== reversals[i])
            diagnostics.push(
              `${id}: source material orientation is unqualified at saved open arc ${key(n)}; geometry remains displayed`,
            );
        }
      } catch (failure: unknown) {
        record.reason =
          failure instanceof Error ? failure.message : String(failure);
        diagnostics.push(`${id}: open grid unresolved: ${record.reason}`);
      }
      openReports.runs.push(record);
    }
    return { ...base, construction, diagnostics, openReports };
  }

  /**
   * Prepares outgoing and incoming edges for ordinary open runs.
   *
   * Supply a complete saved sidecar, a positive physical tolerance and the
   * requested quadratic or ruled operator. Each incidence is addressed by its
   * section and arc, and retains the pair order and reversal flag. Unsupported
   * groups remain explicit counts. Invalid admission throws.
   */
  export function prepareOpenRuns(
    bundle: IAutoMovieRecoveryMeshSections,
    graph: IAutoMovieRecoveryOpenContinuation,
    operator: "quadratic" | "ruled",
  ): IRecoveryOpenRuns {
    if (
      (operator !== "quadratic" && operator !== "ruled") ||
      bundle.policy.toleranceMm <= 0
    )
      throw new Error(
        "Explicit interpolation and a positive physical approximation budget required",
      );
    const {
      outgoing,
      incoming,
      pairs,
      unsupportedGroups,
      unsupportedGroupsWithOpenArcs,
    }: IAutoMovieRecoveryLocalContinuationPreparation.IResult =
      AutoMovieRecoveryOpenRun.prepareLocalContinuation(bundle, graph);
    return {
      outgoing,
      incoming,
      pairs,
      unsupportedGroups,
      unsupportedGroupsWithOpenArcs,
    };
  }
  /**
   * Normalizes the phase widths of one saved open millimetre cubic.
   *
   * Pass true to reverse both span order and the controls within each span. The
   * returned phase widths cover the unit interval while coefficient coordinates
   * stay in millimetres. Closed or unrepresentable phases throw.
   */
  export function normalizePath(
    curve: IAutoMovieCubicBezierCurve64,
    reverse: boolean,
  ): IAutoMovieCubicBezierCurve64 {
    if (
      curve.closed ||
      curve.unit !== "mm" ||
      curve.phaseIntervals.length !== curve.spans.length
    )
      throw new Error("Saved open cubic millimetre authority required");
    const widths: number[] = reverse
      ? [...curve.phaseIntervals].reverse()
      : [...curve.phaseIntervals];
    const total: number = widths.reduce(
      (sum: number, h: number): number => sum + h,
      0,
    );
    if (total <= 0) throw new Error("Open curve phase cannot be normalized");
    let prefix: number = 0;
    const phaseIntervals: number[] = widths.map(
      (width: number, i: number): number => {
        const value: number =
          i + 1 === widths.length ? 1 - prefix : width / total;
        if (value <= 0)
          throw new Error("Normalized open phase interval is not representable");
        prefix += value;
        return value;
      },
    );
    const spans: AutoMovieCubicBezierControls3[] = reverse
      ? [...curve.spans]
          .reverse()
          .map(
            (
              span: AutoMovieCubicBezierControls3,
            ): AutoMovieCubicBezierControls3 => [
              span[3],
              span[2],
              span[1],
              span[0],
            ],
          )
      : [...curve.spans];
    AutoMovieEngineCurve.compileNormalizedPhases64(
      phaseIntervals,
      spans.length,
    );
    return {
      ...curve,
      closed: false,
      phaseUnit: "normalized",
      phaseIntervals,
      spans,
    };
  }
}

type IRecoveryOpenRuns = Omit<
  IAutoMovieRecoveryLocalContinuationPreparation.IResult,
  "key"
>;
