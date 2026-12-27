import { AutoMovieGeometryText } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
} from "@automovie/interface";
import type {
  AutoMovieRecoveryRefusalCode,
  IAutoMovieRecoveryMultiBoundaryChart,
  IAutoMovieRecoveryMultiBoundarySurfaceAnalysis,
} from "../contracts";

import { keyRecoveryMeshEdge } from "../mesh-topology/keyRecoveryMeshEdge";
import { walkRecoveryComponents } from "../mesh-topology/walkRecoveryComponents";
import { RecoveryRefusal } from "../operation-results/RecoveryRefusal";
import {
  analyzeRecoveryMultiBoundarySurface,
} from "./analyzeRecoveryMultiBoundarySurface";
import { createRecoverySurfaceCut } from "./createRecoverySurfaceCut";

/**
 * Opens one orientable surface into a disk along its own edges, with any
 * number of handles and borders, or none. A disk comes back uncut.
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
  if (source.cycles.length !== input.cycles.length)
    fail(
      "the supplied cycles are not all the borders of the surface",
      "invalid-input",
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
  // The paths begin at the longest border, or at the first key without one.
  const longest: number = input.cycles.reduce(
    (best: number, _: readonly number[], i: number): number =>
      cyclePerimeters[i]! > cyclePerimeters[best]! ||
      (cyclePerimeters[i] === cyclePerimeters[best] &&
        byKey(anchors[i]!, anchors[best]!) < 0)
        ? i
        : best,
    0,
  );
  const root: number =
    anchors[longest] ??
    input.vertexKeys.reduce(
      (best: number, _: string, id: number): number =>
        byKey(id, best) < 0 ? id : best,
      0,
    );
  const cut: Set<number> = createRecoverySurfaceCut(
    source,
    input.cycles,
    root,
    input.vertexKeys,
  );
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
    verticesMm.length - result.edges.size + triangles.length !== 1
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
