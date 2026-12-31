import { AutoMovieGeometryMath } from "@automovie/geometry";

import { lowerSum } from "../clearance/lowerSum";
import { upperHypot3 } from "../clearance/upperHypot3";
import { upperSum } from "../clearance/upperSum";
import type { ICrossingDirection } from "./ICrossingDirection";
import type { ICrossingPart } from "./ICrossingPart";
import { placeOnCrossingEdge } from "./placeOnCrossingEdge";
import { reachBesideTriangle } from "./reachBesideTriangle";

/**
 * Prepare questions about the way along an edge of one surface beside the other one. Each search
 * is one test, and an answer is `null` when the budget ends.
 */
export function prepareCrossingWalk({
  mover,
  holder,
  law,
  record,
  budget,
}: ICrossingDirection): {
  /** Metres of an edge, rounded up. */
  readonly lengthOf: (edge: number) => number;
  /**
   * Go from one share of an edge towards another one as long as it surely keeps off the other
   * surface, and tell the share at which this ends.
   */
  readonly keepOff: (edge: number, from: number, to: number) => number | null;
  /** Whether no place between two shares lies beyond the least that any place admits. */
  readonly isShallow: (edge: number, from: number, to: number) => boolean | null;
  /** Metres that are too short to matter. */
  readonly finest: number;
} {
  const { positions, edges }: ICrossingPart = mover;
  const finest: number = record.tolerance / 64;
  const weights: Float64Array = new Float64Array(3);

  function lengthOf(edge: number): number {
    const from: number = 3 * edges[2 * edge]!;
    const to: number = 3 * edges[2 * edge + 1]!;
    function along(axis: number): number {
      const a: number = positions[from + axis]!;
      const b: number = positions[to + axis]!;
      return upperSum(Math.max(a, b), -Math.min(a, b));
    }
    return upperHypot3(along(0), along(1), along(2));
  }
  /** The distance of a place tells how far the way on from it is free. */
  function keepOff(edge: number, from: number, to: number): number | null {
    const length: number = lengthOf(edge);
    let at: number = from;
    for (let step: number = 0; step < MOST_STEPS && at !== to; ++step) {
      if (--budget.left < 0) return null;
      const near = holder.nearest(placeOnCrossingEdge(mover, edge, at))!;
      const room: number = lowerSum(lowerSum(near.distance, -near.error), -record.error);
      const isFree: boolean = room > finest;
      if (!isFree) break;
      if (room >= length) return to;
      const share: number = AutoMovieGeometryMath.adjacentFloat64(room / length, false);
      at = to > at ? Math.min(to, lowerSum(at, share)) : Math.max(to, upperSum(at, -share));
    }
    return at;
  }
  function isShallow(edge: number, from: number, to: number): boolean | null {
    if (law.least === Infinity) return true;
    const most: number = lowerSum(lowerSum(law.least, record.tolerance), -record.error);
    const length: number = lengthOf(edge);
    const end: [number, number, number] = placeOnCrossingEdge(mover, edge, to);
    let at: number = from;
    while (at < to) {
      if (--budget.left < 0) return null;
      const point: [number, number, number] = placeOnCrossingEdge(mover, edge, at);
      // A triangle within half of that depth leaves room to go on beside it.
      const near = holder.nearest(point, { enough: Math.max(0, most) / 2 })!;
      const reach: number | null = reachBesideTriangle(
        holder, near.triangle, point, end, most, weights,
      );
      if (reach === 1) return true;
      const step: number = reach === null ? 0 : reach * (to - at);
      const isLong: boolean = step * length > finest;
      if (!isLong) return false;
      at = lowerSum(at, AutoMovieGeometryMath.adjacentFloat64(step, false));
    }
    return true;
  }
  return { lengthOf, keepOff, isShallow, finest };
}

/**
 * Towards a surface the steps shrink by a fixed share each time, so few of them reach it. One that
 * runs along the surface ends here, and the rest of its way is taken as unknown.
 */
const MOST_STEPS: number = 64;
