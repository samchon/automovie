import type { ILooseMesh } from "./ILooseMesh";
import { squared } from "./squared";

/**
 * Measure how far each point of a mesh lies from some of them along the sides of its cells.
 *
 * @param rest Three numbers for each point, metres.
 * @param seats The points from which it is measured.
 * @reference Dijkstra, A note on two problems in connexion with graphs, Numerische Mathematik 1, 1959: the shortest way
 *   over the sides, here by sweeps in both directions until nothing gets nearer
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
  for (const seat of seats) {
    distances[seat] = 0;
    ends[seat] = seat;
  }
  function near(a: number, b: number): boolean {
    const way: number = distances[a] + Math.sqrt(
      squared(rest[3 * a] - rest[3 * b]) + squared(rest[3 * a + 1] - rest[3 * b + 1]) + squared(rest[3 * a + 2] - rest[3 * b + 2]),
    );
    if (!(way < distances[b])) return false;
    distances[b] = way;
    nexts[b] = a;
    ends[b] = ends[a];
    return true;
  }
  for (let moved: boolean = true, back: boolean = false; moved; back = !back) {
    moved = false;
    for (let k: number = 0; k < parents.length; ++k) {
      const cell: number = width * (back ? parents.length - 1 - k : k);
      for (let i: number = 0; i < width; ++i)
        for (let j: number = 0; j < width; ++j)
          if (i !== j && near(cells[cell + i], cells[cell + j])) moved = true;
    }
  }
  return { distances, nexts, ends };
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
