import type { IAutoMovieMotionTrajectoryInterval } from "@automovie/interface";

/** Differentiate one component of a fixed-step cubic Hermite state. */
export function derivativePhysicalPropFlutter(
  knot: IAutoMovieMotionTrajectoryInterval,
  index: number,
  u: number,
  width: number,
): number {
  return (6 *
    u *
    (1 -
    u) *
    (knot.endState[index]! -
    knot.startState[index]!)) / width +
    (1 - u) * (1 - 3 * u) * knot.first[index]! +
    u * (3 * u - 2) * knot.last[index]!;
}
