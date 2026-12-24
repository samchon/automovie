import type {
  AutoMovieRecoveryRefusalCode,
  IAutoMovieRecoveryDirectedEdgeIncidence,
  IAutoMovieRecoveryFeatureChartCuts,
  IAutoMovieRecoveryFeatureChartCutsSeams,
  IAutoMovieRecoveryIndexedCrease,
  IAutoMovieRecoveryObservedMeshTopology,
} from "@automovie/interface";

import { keyRecoveryMeshEdge } from "../mesh-topology/keyRecoveryMeshEdge";

/** Describe maximal declared feature paths and both coherent cut banks. */
export function extractRecoveryFeatureChartSeams(
  context: IAutoMovieRecoveryFeatureChartCutsSeams.IContext,
  fail: (reason: string, code: AutoMovieRecoveryRefusalCode) => never,
  lex: (a: string, b: string) => number,
): IAutoMovieRecoveryFeatureChartCuts.IResult {
  const {
    subdivided,
    expanded,
    physical,
    occurrences,
    remap,
    actual,
    localOf,
    chartOf,
    charts,
    triangles,
    insertions,
    diagnostics,
    observationDisplacementUpperMm,
  }: {
    subdivided: IAutoMovieRecoveryObservedMeshTopology;
    expanded: Map<number, IAutoMovieRecoveryIndexedCrease>;
    physical: string[];
    occurrences: string[];
    remap: Map<number, number>[];
    actual: IAutoMovieRecoveryObservedMeshTopology;
    localOf: Map<number, number>;
    chartOf: Map<number, number>;
    charts: IAutoMovieRecoveryFeatureChartCuts.IResult["charts"];
    triangles: [number, number, number][];
    insertions: IAutoMovieRecoveryFeatureChartCuts.IResult["insertions"];
    diagnostics: string[];
    observationDisplacementUpperMm: number;
  } = context;
  type Arc = {
    vertices: number[];
    edges: number[];
    closed: boolean;
  };
  const featureAt: Map<number, number[]> = new Map(),
    visited: Set<number> = new Set(),
    arcs: Arc[] = [],
    physicalBoundary: Set<number> = new Set(subdivided.cycles.flat());
  function compareVertex(a: number, b: number): number {
    return (
      lex(physical[a]!, physical[b]!) || lex(occurrences[a]!, occurrences[b]!)
    );
  }
  function isReversedPath(path: readonly number[]): boolean {
    for (let i: number = 0, j: number = path.length - 1; i < j; ++i, --j) {
      const order: number = compareVertex(path[j]!, path[i]!);
      if (order !== 0) return order < 0;
    }
    return false;
  }
  function compareVertexPath(
    a: readonly number[],
    b: readonly number[],
  ): number {
    const limit: number = Math.min(a.length, b.length);
    for (let i: number = 0; i < limit; ++i) {
      const order: number = compareVertex(a[i]!, b[i]!);
      if (order !== 0) return order;
    }
    return a.length - b.length;
  }
  for (const [key, feature] of expanded)
    for (const id of [feature.a, feature.b]) {
      const rows: number[] = featureAt.get(id) ?? [];
      rows.push(key);
      featureAt.set(id, rows);
    }
  // Two feature edges at an existing physical boundary have three incident fans.
  // They cannot continue one two-bank arc through that boundary junction.
  function junction(id: number): boolean {
    return featureAt.get(id)!.length !== 2 || physicalBoundary.has(id);
  }
  function installArc(path: number[], edges: number[], closed: boolean): void {
    const reversed: boolean = isReversedPath(path);
    arcs.push({
      vertices: reversed ? [...path].reverse() : path,
      edges: reversed ? [...edges].reverse() : edges,
      closed,
    });
  }
  function walk(first: number, firstEdge: number): void {
    const path: number[] = [first],
      edges: number[] = [];
    let current: number = first,
      key: number = firstEdge;
    for (;;) {
      if (visited.has(key))
        fail("a maximal feature chain revisits an edge", "internal");
      visited.add(key);
      edges.push(key);
      const feature: IAutoMovieRecoveryIndexedCrease = expanded.get(key)!,
        next: number = feature.a === current ? feature.b : feature.a;
      path.push(next);
      if (next === first) {
        if (!junction(first)) installArc(path, edges, true);
        else {
          const anchor: number = path
              .slice(1, -1)
              .reduce(
                (best: number, id: number): number =>
                  compareVertex(id, best) < 0 ? id : best,
                path[1]!,
              ),
            at: number = path.indexOf(anchor);
          if (at <= 0 || at >= path.length - 1)
            fail(
              "a junction-return feature loop lacks a distinct interior arc anchor",
              "collapsed",
            );
          installArc(path.slice(0, at + 1), edges.slice(0, at), false);
          installArc(path.slice(at), edges.slice(at), false);
          diagnostics.push(
            `junction-return-loop-split:${JSON.stringify({ junction: physical[first], anchor: physical[anchor] })}`,
          );
        }
        break;
      }
      const outgoing: number[] = featureAt.get(next)!;
      if (junction(next)) {
        installArc(path, edges, false);
        break;
      }
      current = next;
      key = outgoing[0] === key ? outgoing[1]! : outgoing[0]!;
    }
  }
  const orderedVertices: number[] = [...featureAt.keys()].sort(compareVertex);
  for (const id of orderedVertices)
    featureAt.get(id)!.sort((a: number, b: number): number => {
      const x: IAutoMovieRecoveryIndexedCrease = expanded.get(a)!,
        y: IAutoMovieRecoveryIndexedCrease = expanded.get(b)!;
      return compareVertex(x.a === id ? x.b : x.a, y.a === id ? y.b : y.a);
    });
  for (const id of orderedVertices)
    if (junction(id))
      for (const key of featureAt.get(id)!)
        if (!visited.has(key)) walk(id, key);
  for (const id of orderedVertices)
    for (const key of featureAt.get(id)!) if (!visited.has(key)) walk(id, key);
  arcs.sort((a: Arc, b: Arc): number =>
    compareVertexPath(a.vertices, b.vertices),
  );
  const seams: IAutoMovieRecoveryFeatureChartCuts.IResult["seams"] = [];
  for (const arc of arcs) {
    const banks: [number[], number[]] = [[], []];
    for (let k: number = 0; k < arc.edges.length; k++) {
      const a: number = arc.vertices[k]!,
        b: number = arc.vertices[k + 1]!,
        rows: IAutoMovieRecoveryDirectedEdgeIncidence[] = subdivided.edges.get(
          arc.edges[k]!,
        )!;
      const forward: IAutoMovieRecoveryDirectedEdgeIncidence | undefined =
          rows.find(
            (row: IAutoMovieRecoveryDirectedEdgeIncidence): boolean =>
              row.a === a && row.b === b,
          ),
        backward: IAutoMovieRecoveryDirectedEdgeIncidence | undefined =
          rows.find(
            (row: IAutoMovieRecoveryDirectedEdgeIncidence): boolean =>
              row.a === b && row.b === a,
          );
      if (!forward || !backward)
        fail(
          "a feature arc lacks opposite coherent source incidents",
          "not-manifold",
        );
      for (let bank: number = 0; bank < 2; bank++) {
        const row: IAutoMovieRecoveryDirectedEdgeIncidence =
            bank === 0 ? forward! : backward!,
          from: number = remap[a]!.get(row.face)!,
          to: number = remap[b]!.get(row.face)!;
        const actualRows:
          | IAutoMovieRecoveryDirectedEdgeIncidence[]
          | undefined = actual.edges.get(keyRecoveryMeshEdge(from, to));
        if (
          actualRows?.length !== 1 ||
          actualRows[0]!.a !== (bank === 0 ? from : to) ||
          actualRows[0]!.b !== (bank === 0 ? to : from)
        )
          fail(
            "a feature bank disagrees with actual coherent boundary incidence",
            "internal",
          );
        if (banks[bank]!.length && banks[bank]!.at(-1) !== from)
          fail("a degree-two feature bank changes its incident fan", "internal");
        if (!banks[bank]!.length) banks[bank]!.push(from);
        banks[bank]!.push(to);
      }
    }
    function bind(path: number[]): IRecoveryFeatureChartCutsSeamsBindResult {
      const chart: number = chartOf.get(path[0]!)!;
      if (
        path.some((id: number): boolean => chartOf.get(id) !== chart) ||
        (arc.closed && path[0] !== path.at(-1))
      )
        fail(
          "a maximal feature bank is not one supported chart path",
          "internal",
        );
      return {
        chart,
        path: path.map((id: number): number => localOf.get(id)!),
      };
    }
    const bindings: IAutoMovieRecoveryFeatureChartCuts.IResult["seams"][number]["banks"] =
      [bind(banks[0]), bind(banks[1])];
    seams.push({
      id: `feature-arc.${seams.length}`,
      kind: "crease",
      closed: arc.closed,
      physicalPath: arc.vertices.map((id: number): string => physical[id]!),
      banks: bindings,
    });
  }
  if (
    visited.size !== expanded.size ||
    charts.reduce(
      (sum: number, chart: (typeof charts)[number]): number =>
        sum + chart.triangles.length,
      0,
    ) !== triangles.length
  )
    fail("feature or source-triangle ownership is incomplete", "internal");
  diagnostics.push(
    "Private cut charts retain actual boundary cycles; disk topology, UV injectivity, compact curve fitting, shared partial-arc authority and generated normal fans remain separate qualifications.",
  );
  return {
    charts,
    seams,
    insertions,
    observationDisplacementUpperMm,
    diagnostics,
  };
}

interface IRecoveryFeatureChartCutsSeamsBindResult {
  chart: number;
  path: number[];
}
