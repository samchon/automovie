import {
  AutoMovieGeometryMath,
  AutoMovieGeometryBinary64Operations as Binary,
} from "@automovie/geometry";
import type {
  IAutoMovieProjectileFlight,
  IAutoMovieWorldBounds,
  IAutoMovieMotionFlightLaunch as Launch,
} from "@automovie/interface";

/**
 * Certify single-apex vertical monotonicity and enclose the swept sphere of a
 * quadratic-drag Hermite trajectory using Bernstein control points.
 *
 * Each Hermite cubic segment lies inside the convex hull of its four Bezier
 * controls. Requiring at most one vertical-velocity sign change (+ to -) across
 * all Bernstein derivative controls guarantees at most one descending crossing
 * of every horizontal plane below launch.
 */
export function prepareDragSweep(
  { origin, radius, scope }: Launch,
  flight: IAutoMovieProjectileFlight,
): IAutoMovieWorldBounds | null {
  if (radius <= 0) return null;
  const min = { ...origin };
  const max = { ...origin };
  let falling: boolean = false;
  const duration: number = scope.end - scope.start;
  for (let t: number = 0; t < duration;) {
    const { start, end, startState: a, endState: b } = flight.interval(t);
    const h: number = end - start;
    // Detect degenerate or overflowed interval length.
    if (
      start > t ||
      t >= end ||
      h <= 0 ||
      AutoMovieGeometryMath.overflowsBinary64(h)
    )
      return null;
    const middle = Binary.binary64SumProductsSign([
      [3, b.position.y],
      [-3, a.position.y],
      [-h, a.velocity.y],
      [-h, b.velocity.y],
    ]);
    if (middle === undefined) return null;
    for (const rate of [a.velocity.y, middle, b.velocity.y]) {
      if (
        AutoMovieGeometryMath.overflowsBinary64(rate) ||
        (falling &&
        rate > 0)
      )
        return null;
      if (rate < 0) falling = true;
    }
    for (const axis of ["x", "y", "z"] as const) {
      const first: number = a.position[axis];
      const last: number = b.position[axis];
      const left: number = first + (h * a.velocity[axis]) / 3;
      const right: number = last - (h * b.velocity[axis]) / 3;
      min[axis] = Math.min(min[axis], first, left, right, last);
      max[axis] = Math.max(max[axis], first, left, right, last);
    }
    t = end;
  }
  for (const axis of ["x", "y", "z"] as const) {
    min[axis] -= radius;
    max[axis] += radius;
    // Detect this operation's own arithmetic overflow or collapsed bounds.
    if (
      AutoMovieGeometryMath.overflowsBinary64(min[axis]) ||
      AutoMovieGeometryMath.overflowsBinary64(max[axis]) ||
      min[axis] >= max[axis]
    )
      return null;
  }
  return { min, max };
}
