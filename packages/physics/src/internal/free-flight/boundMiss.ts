import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import { upperHypot3 } from "../clearance/upperHypot3";
import { upperProduct } from "../clearance/upperProduct";
import type { IMiss } from "./IMiss";
import { SPARE } from "./SPARE";
import { upperTotal } from "./upperTotal";

/**
 * Bound what a mean pull leaves of a speed while the true one goes from one reading to another.
 *
 * Between both readings the true pull leaves the line by no more than its change tells. The integral of what a line has beside
 * the mean is a parabola, which lies within its three control points and has their mean.
 *
 * @param length Seconds of the part.
 * @param gained What the flight gains of the speed over it.
 * @param begins The true pull at the begin.
 * @param ends That at the end.
 * @param change How the true pull changes, in the unit of both.
 * @param blur What rounding leaves of the speed.
 */
export function boundMiss({ length, gained, begins, ends, change: { terms, rest }, blur }: {
  readonly length: number;
  readonly gained: ArrayLike<number>;
  readonly begins: ArrayLike<number>;
  readonly ends: ArrayLike<number>;
  readonly change: AutoMoviePhysicsInfluencePreparing.IChange;
  readonly blur: number;
}): IMiss {
  const norm = (one: (axis: number) => number): number => upperHypot3(one(0), one(1), one(2));
  const first = (axis: number): number => length * begins[axis]! - gained[axis]!;
  const last = (axis: number): number => length * ends[axis]! - gained[axis]!;
  const bend: number = Math.min(
    upperProduct(upperProduct(terms[2] ?? Infinity, length), length) / 4,
    // A vector of a bounded rate alone is within half of its way of the line.
    upperProduct(terms[1] ?? Infinity, length) / 2,
  );
  const sizes: number = norm((axis) => Math.abs(gained[axis]!) + length * (Math.abs(begins[axis]!) + Math.abs(ends[axis]!)));
  const left: number = upperTotal(upperProduct(length, upperTotal(bend, rest, rest)), upperProduct(SPARE, sizes), blur);
  const closing: number = norm((axis) => (first(axis) + last(axis)) / 2);
  return {
    most: upperTotal(Math.max(norm((axis) => first(axis) / 2), closing), left),
    last: upperTotal(closing, left),
    sum: upperProduct(length, upperTotal(norm((axis) => (2 * first(axis) + last(axis)) / 6), left)),
  };
}
