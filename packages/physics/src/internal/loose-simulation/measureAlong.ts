import { AutoMovieGeometryPriorityQueueOperations } from "@automovie/geometry";

import type { ILooseMesh } from "./ILooseMesh";
import { squared } from "./squared";

/**
 * Measure how far each point of a mesh lies from some of them along the sides of its cells.
 *
 * Uses multi-source Dijkstra over the cell-edge graph so each reachable point is settled once
 * in `O((V + E) log V)` instead of sweeping all cells until convergence.
 *
 * @param rest Three numbers for each point, metres.
 * @param seats The points from which it is measured.
 * @reference Dijkstra, A note on two problems in connexion with graphs, Numerische Mathematik 1, 1959
 */
export function measureAlong(
  { count, cells, parents }: Pick<ILooseMesh, "count" | "cells" | "parents">,
  rest: Float64Array,
  seats: readonly number[],
): IAlong {
  const width: number = cells.length / Math.max(1, parents.length);
  const distances: Float64Array = new Float64Array(count).fill(Infinity);
  const nexts: Int32Array = new Int32Array(count).fill(-1);
  const ends: Int32Array = new Int32Array(count).fill(-1);
  if (count === 0 || seats.length === 0) return { distances, nexts, ends };

  // Build compact adjacency list from unique cell edges.
  const neighborLists: number[][] = Array.from({ length: count }, () => []);
  const lengthLists: number[][] = Array.from({ length: count }, () => []);
  const seenEdges: Set<number> = new Set();
  for (let k: number = 0; k < parents.length; ++k) {
    const cell: number = width * k;
    for (let i: number = 0; i < width; ++i) {
      const a: number = cells[cell + i]!;
      for (let j: number = i + 1; j < width; ++j) {
        const b: number = cells[cell + j]!;
        if (a === b) continue;
        const lo: number = a < b ? a : b;
        const hi: number = a < b ? b : a;
        const key: number = lo * count + hi;
        if (seenEdges.has(key)) continue;
        seenEdges.add(key);
        const edgeLen: number = Math.sqrt(
          squared(rest[3 * a]! - rest[3 * b]!) +
            squared(rest[3 * a + 1]! - rest[3 * b + 1]!) +
            squared(rest[3 * a + 2]! - rest[3 * b + 2]!),
        );
        neighborLists[a]!.push(b);
        lengthLists[a]!.push(edgeLen);
        neighborLists[b]!.push(a);
        lengthLists[b]!.push(edgeLen);
      }
    }
  }

  const heap = AutoMovieGeometryPriorityQueueOperations.createBinaryMinHeap<IQueueEntry>(
    (a, b) => a.distance < b.distance || (a.distance === b.distance && a.node < b.node),
  );
  for (const seat of seats) {
    if (distances[seat] === 0) continue;
    distances[seat] = 0;
    ends[seat] = seat;
    heap.push({ node: seat, distance: 0 });
  }

  while (heap.size() > 0) {
    const { node, distance } = heap.pop();
    if (distance > distances[node]!) continue;
    const neighbors: readonly number[] = neighborLists[node]!;
    const edgeLens: readonly number[] = lengthLists[node]!;
    for (let i: number = 0; i < neighbors.length; ++i) {
      const target: number = neighbors[i]!;
      const way: number = distance + edgeLens[i]!;
      if (way < distances[target]!) {
        distances[target] = way;
        nexts[target] = node;
        ends[target] = ends[node]!;
        heap.push({ node: target, distance: way });
      }
    }
  }
  return { distances, nexts, ends };
}

interface IQueueEntry {
  readonly node: number;
  readonly distance: number;
}

/** The ways of all points to the nearest seat. */
interface IAlong {
  /** Metres, infinite for a point that hangs together with no seat. */
  readonly distances: Float64Array;

  /** The next point on the way, or -1. */
  readonly nexts: Int32Array;

  /** The seat at its end, or -1. */
  readonly ends: Int32Array;
}
