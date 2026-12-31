import { AutoMovieGeometryMath } from "@automovie/geometry";

import { upperSum } from "./upperSum";

/**
 * Travel beyond the later of two samples on a straight line for which the gap to
 * a convex solid stays nonnegative.
 *
 * Distance to a convex set is a convex function along a line, so past the later
 * sample the gap never falls faster than it did between the two. The binary64
 * quotient and product are rounded down.
 *
 * @param before Upper bound of the gap at the earlier sample.
 * @param now Lower bound of the gap at the later sample, at least zero.
 * @param span Lower bound of the travel between both samples, above zero.
 * @returns `Infinity` when the gap has not fallen.
 */
export function boundConvexTravel(before: number, now: number, span: number): number {
  const fall: number = upperSum(before, -now);
  if (fall <= 0) return Infinity;
  if (now === 0) return 0;
  const { adjacentFloat64 } = AutoMovieGeometryMath;
  const share: number = adjacentFloat64(Math.min(Number.MAX_VALUE, now / fall), false);
  const travel: number = share * span;
  return travel === 0 ? 0 : adjacentFloat64(Math.min(Number.MAX_VALUE, travel), false);
}
