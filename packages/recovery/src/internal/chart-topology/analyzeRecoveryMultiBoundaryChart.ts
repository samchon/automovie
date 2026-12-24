import { AutoMovieGeometryText } from "@automovie/geometry";
import type {
  AutoMovieRecoveryRefusalCode,
  AutoMovieVector3Tuple,
  IAutoMovieRecoveryMultiBoundaryChart,
  IAutoMovieRecoveryMultiBoundarySurfaceAnalysis,
} from "@automovie/interface";

import { keyRecoveryMeshEdge } from "../mesh-topology/keyRecoveryMeshEdge";
import { walkRecoveryComponents } from "../mesh-topology/walkRecoveryComponents";
import { RecoveryRefusal } from "../operation-results/RecoveryRefusal";
import {
  analyzeRecoveryMultiBoundarySurface,
} from "./analyzeRecoveryMultiBoundarySurface";
import { createRecoveryChartDistanceHeap } from "./createRecoveryChartDistanceHeap";

/**
 * Prepare a private disk from an orientable genus-zero component with
 * multiple boundaries by choosing cuts between its observed cycles.
 */
export function analyzeRecoveryMultiBoundaryChart(
  input: IAutoMovieRecoveryMultiBoundaryChart.IInput,
): IAutoMovieRecoveryMultiBoundaryChart.IResult {
  function fail(reason: string, code: AutoMovieRecoveryRefusalCode): never {
    throw new RecoveryRefusal(
      code,
      `Unsupported multi-boundary chart: ${reason}`,
    );
  }
  const count: number = input.verticesMm.length;
  if (
    count < 3 ||
    !input.triangles.length ||
    input.vertexKeys.length !== count ||
    new Set(input.vertexKeys).size !== count ||
    input.vertexKeys.some((key: string): boolean => !key.length)
  )
    fail(
      "positions and unique nonempty source keys are required",
      "invalid-input",
    );
  function byKey(a: number, b: number): number {
    return input.vertexKeys[a]! < input.vertexKeys[b]!
      ? -1
      : input.vertexKeys[a]! > input.vertexKeys[b]!
        ? 1
        : 0;
  }
  function analyze(
    vertices: readonly Readonly<AutoMovieVector3Tuple>[],
    triangles: readonly (readonly [number, number, number])[],
  ): IAutoMovieRecoveryMultiBoundarySurfaceAnalysis.IResult {
    return analyzeRecoveryMultiBoundarySurface(vertices, triangles, fail);
  }
  const source: IAutoMovieRecoveryMultiBoundarySurfaceAnalysis.IResult =
    analyze(input.verticesMm, input.triangles);
  if (
    input.cycles.length < 2 ||
    source.cycles.length !== input.cycles.length ||
    count - source.edges.size + input.triangles.length !==
      2 - input.cycles.length
  )
    fail(
      "at least two complete boundaries on a genus-zero surface are required",
      "topology",
    );
  const boundaryCycleOf: Map<number, number> = new Map(),
    cyclePerimeters: number[] = [],
    anchors: number[] = [];
  input.cycles.forEach((cycle: readonly number[], cycleId: number): void => {
    if (cycle.length < 3)
      fail(
        "a supplied boundary cycle needs at least three vertices",
        "invalid-input",
      );
    for (let i: number = 0; i < cycle.length; i++) {
      const a: number = cycle[i]!,
        b: number = cycle[(i + 1) % cycle.length]!;
      if (a < 0 || a >= count || boundaryCycleOf.has(a))
        fail(
          "supplied boundary cycles repeat or intersect vertices",
          "invalid-input",
        );
      const rows: IRecoveryMultiBoundaryChartRow[] | undefined =
        source.edges.get(keyRecoveryMeshEdge(a, b));
      if (rows?.length !== 1 || rows[0]!.a !== a || rows[0]!.b !== b)
        fail(
          "a supplied cycle disagrees with coherent boundary incidence",
          "invalid-input",
        );
      boundaryCycleOf.set(a, cycleId);
    }
    const anchor: number = cycle.reduce(
      (best: number, id: number): number => (byKey(id, best) < 0 ? id : best),
      cycle[0]!,
    );
    anchors.push(anchor);
    const at: number = cycle.indexOf(anchor);
    let perimeter: number = 0;
    for (let i: number = 0; i < cycle.length; i++)
      perimeter += source.adjacency[cycle[(at + i) % cycle.length]!]!.get(
        cycle[(at + i + 1) % cycle.length]!,
      )!;
    if (perimeter <= 0)
      fail("a boundary perimeter is unrepresentable", "collapsed");
    cyclePerimeters.push(perimeter);
  });
  if (
    boundaryCycleOf.size !==
    source.cycles.reduce(
      (sum: number, cycle: number[]): number => sum + cycle.length,
      0,
    )
  )
    fail("supplied cycles omit a source boundary", "invalid-input");
  const root: number = input.cycles.reduce(
    (best: number, _: readonly number[], i: number): number =>
      cyclePerimeters[i]! > cyclePerimeters[best]! ||
      (cyclePerimeters[i] === cyclePerimeters[best] &&
        byKey(anchors[i]!, anchors[best]!) < 0)
        ? i
        : best,
    0,
  );
  const connectedCycles: Set<number> = new Set([root]),
    connectedVertices: Set<number> = new Set(input.cycles[root]),
    cut: Set<number> = new Set();
  while (connectedCycles.size < input.cycles.length) {
    const distance: Float64Array = new Float64Array(count).fill(Infinity),
      previous: Int32Array = new Int32Array(count).fill(-1),
      settled: Uint8Array = new Uint8Array(count);
    const heap = createRecoveryChartDistanceHeap(input.vertexKeys);
    for (const vertex of connectedVertices) {
      distance[vertex] = 0;
      heap.push(vertex, 0);
    }
    let target: number = -1;
    while (heap.size()) {
      const current: ReturnType<typeof heap.pop> = heap.pop();
      if (
        settled[current.vertex] ||
        current.distance !== distance[current.vertex]
      )
        continue;
      settled[current.vertex] = 1;
      const cycle: number | undefined = boundaryCycleOf.get(current.vertex);
      if (cycle !== undefined && !connectedCycles.has(cycle)) {
        target = current.vertex;
        break;
      }
      for (const [next, length] of source.adjacency[current.vertex]!) {
        if (
          settled[next] ||
          source.edges.get(keyRecoveryMeshEdge(current.vertex, next))!.length !== 2
        )
          continue;
        const candidate: number = current.distance + length;
        if (candidate <= current.distance)
          fail(
            "an accumulated interior-edge path length is unrepresentable",
            "collapsed",
          );
        if (
          candidate < distance[next]! ||
          (candidate === distance[next] &&
            previous[next]! >= 0 &&
            byKey(current.vertex, previous[next]!) < 0)
        ) {
          distance[next] = candidate;
          previous[next] = current.vertex;
          heap.push(next, candidate);
        }
      }
    }
    if (target < 0)
      fail(
        "no interior-edge forest connects all boundary cycles",
        "not-connected",
      );
    const path: number[] = [target];
    let current: number = target;
    while (previous[current]! >= 0) {
      const from: number = previous[current]!;
      cut.add(keyRecoveryMeshEdge(from, current));
      path.push(from);
      current = from;
      if (path.length > count)
        fail("a shortest-path predecessor cycle is unsupported", "internal");
    }
    if (!connectedVertices.has(current) || path.length < 2)
      fail(
        "a cut path does not join a new boundary to the existing tree",
        "internal",
      );
    const cycle: number = boundaryCycleOf.get(target)!;
    connectedCycles.add(cycle);
    for (const vertex of input.cycles[cycle]!) connectedVertices.add(vertex);
    for (const vertex of path) connectedVertices.add(vertex);
  }
  const vertexOrder: number[] = Array.from(
    { length: count },
    (_: unknown, i: number): number => i,
  ).sort((a: number, b: number): number =>
    AutoMovieGeometryText.compareCodeUnits(
      input.vertexKeys[a]!,
      input.vertexKeys[b]!,
    ),
  );
  const vertexRank: Int32Array = new Int32Array(count);
  for (let rank: number = 0; rank < count; ++rank)
    vertexRank[vertexOrder[rank]!] = rank;
  const faceRanks: Int32Array = new Int32Array(input.triangles.length * 3);
  for (let face: number = 0; face < input.triangles.length; ++face) {
    const triangle: readonly [number, number, number] = input.triangles[face]!;
    let r0: number = vertexRank[triangle[0]]!;
    let r1: number = vertexRank[triangle[1]]!;
    let r2: number = vertexRank[triangle[2]]!;
    if (r0 > r1) {
      const tmp: number = r0;
      r0 = r1;
      r1 = tmp;
    }
    if (r1 > r2) {
      const tmp: number = r1;
      r1 = r2;
      r2 = tmp;
    }
    if (r0 > r1) {
      const tmp: number = r0;
      r0 = r1;
      r1 = tmp;
    }
    const base: number = face * 3;
    faceRanks[base] = r0;
    faceRanks[base + 1] = r1;
    faceRanks[base + 2] = r2;
  }
  function compareFaces(a: number, b: number): number {
    const ia: number = a * 3;
    const ib: number = b * 3;
    return (
      faceRanks[ia]! - faceRanks[ib]! ||
      faceRanks[ia + 1]! - faceRanks[ib + 1]! ||
      faceRanks[ia + 2]! - faceRanks[ib + 2]!
    );
  }
  const verticesMm: Readonly<AutoMovieVector3Tuple>[] = input.verticesMm.map(
    (p: Readonly<AutoMovieVector3Tuple>): Readonly<AutoMovieVector3Tuple> => [
      ...p,
    ],
  ),
    vertexKeys: string[] = [...input.vertexKeys],
    fanFaces: number[] = [];
  const remap: Map<number, number>[] = Array.from(
    input.verticesMm,
    (): Map<number, number> => new Map(),
  );
  for (let vertex: number = 0; vertex < count; vertex++) {
    const neighbors: Map<number, number[]> = new Map(
      source.incident[vertex]!.map((face: number): [number, number[]] => [
        face,
        [],
      ]),
    );
    for (const next of source.adjacency[vertex]!.keys()) {
      const key: number = keyRecoveryMeshEdge(vertex, next),
        rows: IRecoveryMultiBoundaryChartRowsRow[] = source.edges.get(key)!;
      if (rows.length === 2 && !cut.has(key)) {
        neighbors.get(rows[0]!.face)!.push(rows[1]!.face);
        neighbors.get(rows[1]!.face)!.push(rows[0]!.face);
      }
    }
    const ordered: number[] = [...source.incident[vertex]!].sort(compareFaces);
    let components: number = 0;
    for (const fan of walkRecoveryComponents(
      ordered,
      (face: number): number[] => neighbors.get(face)!,
    )) {
      const id: number = components++ === 0 ? vertex : verticesMm.length;
      if (id === verticesMm.length) {
        verticesMm.push([...input.verticesMm[vertex]!]);
        vertexKeys.push(input.vertexKeys[vertex]!);
      }
      fanFaces[id] = fan[0]!;
      for (const face of fan) remap[vertex]!.set(face, id);
    }
  }
  const triangles: [number, number, number][] = input.triangles.map(
    (
      triangle: readonly [number, number, number],
      face: number,
    ): [number, number, number] => [
      remap[triangle[0]]!.get(face)!,
      remap[triangle[1]]!.get(face)!,
      remap[triangle[2]]!.get(face)!,
    ],
  );
  const result: IAutoMovieRecoveryMultiBoundarySurfaceAnalysis.IResult =
      analyze(verticesMm, triangles),
    duplicatedFanVertices: number = verticesMm.length - count;
  if (
    result.cycles.length !== 1 ||
    verticesMm.length - result.edges.size + triangles.length !== 1 ||
    duplicatedFanVertices !== cut.size + input.cycles.length - 1
  )
    fail("the actual remapped topology is not one disk", "internal");
  if (result.cycles[0]!.length !== boundaryCycleOf.size + 2 * cut.size)
    fail(
      "the remapped boundary does not contain exactly the source boundaries and both cut banks",
      "internal",
    );
  // Every corresponding triangle uses bit-identical coordinates in the same order.
  // This checks PL preservation without a tolerance or a geometric welding rule.
  for (let face: number = 0; face < triangles.length; face++)
    for (let k: number = 0; k < 3; k++)
      for (let axis: number = 0; axis < 3; axis++) {
        if (
          !Object.is(
            verticesMm[triangles[face]![k]!]![axis],
            input.verticesMm[input.triangles[face]![k]!]![axis],
          )
        )
          fail(
            "fan remapping changed a source triangle coordinate",
            "internal",
          );
      }
  const sourceAreaDifferenceMm2: number = result.areaMm2 - source.areaMm2;
  if (sourceAreaDifferenceMm2 !== 0)
    fail("fan remapping changed measured source area", "internal");
  const cycle: number[] = result.cycles[0]!,
    anchor: number = cycle.reduce(
      (best: number, id: number): number =>
        vertexKeys[id]! < vertexKeys[best]! ||
        (vertexKeys[id] === vertexKeys[best] &&
          compareFaces(fanFaces[id]!, fanFaces[best]!) < 0)
          ? id
          : best,
      cycle[0]!,
    ),
    at: number = cycle.indexOf(anchor);
  const boundaryCycle: number[] = [...cycle.slice(at), ...cycle.slice(0, at)];
  return {
    verticesMm,
    triangles,
    vertexKeys,
    boundaryCycle,
    cutEdges: cut.size,
    duplicatedFanVertices,
    sourceAreaDifferenceMm2,
  };
}

interface IRecoveryMultiBoundaryChartRow {
  a: number;
  b: number;
  face: number;
}

interface IRecoveryMultiBoundaryChartRowsRow {
  a: number;
  b: number;
  face: number;
}
