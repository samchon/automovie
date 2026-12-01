import { prepareHumanArmHermite } from "./prepareHumanArmHermite";

/*
 * The trajectory's interpolant: Flash and Hogan's minimum-jerk path through
 * the waypoints at their seconds (`HumanMinimumJerkSpline`, Flash and Hogan
 * 1985), a quintic on each interval, continuous through its snap at every
 * interior waypoint and at rest in velocity and acceleration at the first and
 * the last.
 * Parameter times: Ordered waypoint seconds paired with the coordinate rows.
 * Parameter x: Coordinates at every waypoint, with a consistent dimension.
 * Parameter seconds: The instant to read, seconds.
 * Returns: Fresh interpolated coordinates, clamped to the endpoint rows.
 */
export function readHumanArmHermite(
  times: readonly number[],
  x: readonly (readonly number[])[],
  seconds: number,
): number[] {
  return prepareHumanArmHermite(times, x)(seconds).coordinates;
}
