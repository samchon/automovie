import {
  AutoMovieGeometryDisjointSetOperations,
  AutoMovieGeometryText,
} from "@automovie/geometry";
import type {
  IAutoMovieRecoveryDirectedEdgeIncidence,
  IAutoMovieRecoveryMultiBoundarySurfaceAnalysis,
} from "@automovie/interface";

import { keyRecoveryMeshEdge } from "../mesh-topology/keyRecoveryMeshEdge";
import { createRecoveryChartDistanceHeap } from "./createRecoveryChartDistanceHeap";

const createDisjointSet = AutoMovieGeometryDisjointSetOperations.createDisjointSet;
const findDisjointSet = AutoMovieGeometryDisjointSetOperations.findDisjointSet;
const joinDisjointSet = AutoMovieGeometryDisjointSetOperations.joinDisjointSet;

/**
 * Chooses the source edges along which one orientable surface opens into a
 * disk, whatever its handles and borders.
 *
 * Every border counts as one point. A tree of shortest paths from the root
 * reaches all points, and a second tree joins the triangles across the edges
 * that the first one leaves. The edges in neither tree, two for each handle,
 * are cut together with their paths to the root, and so is the path from every
 * other border. The second tree takes the longest loops first, so the cut
 * loops are short. A closed surface without handles is cut along one path.
 *
 * @reference [Greedy optimal homotopy and homology generators](https://jeffe.cs.illinois.edu/pubs/gohog.html): tree and cotree
 *
 * @param surface One connected and coherently wound surface.
 * @param cycles Its complete borders.
 * @param root The vertex at which the paths begin: one of the borders', if any.
 * @param vertexKeys One unique key per vertex, which orders equal lengths.
 * @returns The keys of the edges to cut; none for a disk.
 */
export function createRecoverySurfaceCut(
  surface: IAutoMovieRecoveryMultiBoundarySurfaceAnalysis.IResult,
  cycles: readonly (readonly number[])[],
  root: number,
  vertexKeys: readonly string[],
): Set<number> {
  const count: number = vertexKeys.length;
  // A border stands under its first vertex, any other vertex under itself.
  const point: Int32Array = Int32Array.from(
    { length: count },
    (_: unknown, vertex: number): number => vertex,
  );
  const members: Map<number, readonly number[]> = new Map();
  for (const cycle of cycles) {
    members.set(cycle[0]!, cycle);
    for (const vertex of cycle) point[vertex] = cycle[0]!;
  }
  const start: number = point[root]!;

  const distance: Float64Array = new Float64Array(count).fill(Infinity);
  const previous: Int32Array = new Int32Array(count).fill(-1);
  const settled: Uint8Array = new Uint8Array(count);
  // The vertex at which the tree enters each point.
  const entry: Int32Array = new Int32Array(count).fill(-1);
  const heap: ReturnType<typeof createRecoveryChartDistanceHeap> =
    createRecoveryChartDistanceHeap(vertexKeys);
  let farthest: number = root;
  distance[root] = 0;
  heap.push(root, 0);
  while (heap.size()) {
    const current: ReturnType<typeof heap.pop> = heap.pop();
    if (settled[current.vertex]) continue;
    farthest = current.vertex;
    entry[point[current.vertex]!] = current.vertex;
    for (const vertex of members.get(point[current.vertex]!) ?? [
      current.vertex,
    ]) {
      settled[vertex] = 1;
      distance[vertex] = current.distance;
      for (const [next, length] of surface.adjacency[vertex]!) {
        if (settled[next] || point[next] === point[vertex]) continue;
        const candidate: number = current.distance + length;
        if (
          candidate > distance[next]! ||
          (candidate === distance[next] &&
            vertexKeys[vertex]! >= vertexKeys[previous[next]!]!)
        )
          continue;
        distance[next] = candidate;
        previous[next] = vertex;
        heap.push(next, candidate);
      }
    }
  }

  const cut: Set<number> = new Set();
  function climb(vertex: number): void {
    let at: number = point[vertex]!;
    while (at !== start) {
      const to: number = entry[at]!;
      const from: number = previous[to]!;
      const edge: number = keyRecoveryMeshEdge(from, to);
      if (cut.has(edge)) return;
      cut.add(edge);
      at = point[from]!;
    }
  }
  for (const cycle of cycles) climb(cycle[0]!);

  // With its borders closed, a surface of h handles has V - E + F = 2 - 2h.
  const faces: number =
    surface.incident.reduce(
      (sum: number, around: readonly number[]): number => sum + around.length,
      0,
    ) / 3;
  if (count - surface.edges.size + faces + cycles.length < 2) {
    const tree: Set<number> = new Set();
    for (const [at, to] of entry.entries())
      if (to >= 0 && at !== start)
        tree.add(keyRecoveryMeshEdge(previous[to]!, to));
    const crossings: IRecoverySurfaceCrossing[] = [];
    for (const [edge, rows] of surface.edges) {
      if (rows.length !== 2 || tree.has(edge)) continue;
      const { a, b }: IAutoMovieRecoveryDirectedEdgeIncidence = rows[0]!;
      crossings.push({
        rows,
        length: distance[a]! + distance[b]! + surface.adjacency[a]!.get(b)!,
        word: JSON.stringify(
          [vertexKeys[a]!, vertexKeys[b]!].sort(
            AutoMovieGeometryText.compareCodeUnits,
          ),
        ),
      });
    }
    crossings.sort(
      (a: IRecoverySurfaceCrossing, b: IRecoverySurfaceCrossing): number =>
        b.length - a.length || (a.word < b.word ? -1 : 1),
    );
    const parent: number[] = createDisjointSet(faces);
    for (const { rows } of crossings) {
      const left: number = rows[0]!.face;
      const right: number = rows[1]!.face;
      if (
        findDisjointSet(parent, left) !==
        findDisjointSet(parent, right)
      ) {
        joinDisjointSet(parent, left, right);
        continue;
      }
      climb(rows[0]!.a);
      climb(rows[0]!.b);
      cut.add(keyRecoveryMeshEdge(rows[0]!.a, rows[0]!.b));
    }
  }
  if (cycles.length) return cut;

  if (!cut.size) {
    // One path of two edges at least, so that its two banks bound a disk.
    climb(farthest);
    if (cut.size === 1)
      for (const next of surface.adjacency[farthest]!.keys())
        if (next !== root) {
          cut.add(keyRecoveryMeshEdge(farthest, next));
          break;
        }
    return cut;
  }
  // The path from the root to the first loop opens nothing.
  for (let at: number = root; ; ) {
    const next: number[] = [...surface.adjacency[at]!.keys()].filter(
      (vertex: number): boolean => cut.has(keyRecoveryMeshEdge(at, vertex)),
    );
    if (next.length !== 1) return cut;
    cut.delete(keyRecoveryMeshEdge(at, next[0]!));
    at = next[0]!;
  }
}

/** An edge outside the tree, with the length of the loop that it closes. */
interface IRecoverySurfaceCrossing {
  rows: readonly IAutoMovieRecoveryDirectedEdgeIncidence[];
  length: number;
  word: string;
}
