import type { IHumanQuinticSegmentState } from "./IHumanQuinticSegmentState";

/*
 * A prepared curve's pure reader.
 */
export interface IPrepareHumanKnotTrajectoryTrajectory {
  /*
   * The curve's first second: the first arrival for a fixed timing, zero for
   * an optimal one.
   */
  start: number;

  /*
   * The second its last hold ends.
   */
  end: number;

  /*
   * The position at a second, the first knot's before the start and the
   * last's after the end.
   * Parameter seconds: The instant.
   * Returns: Each coordinate's position.
   */
  position(seconds: number): number[];

  /*
   * The position, velocity, acceleration and jerk at a second, at rest before
   * the start, after the end and in a hold.
   * Parameter seconds: The instant.
   * Returns: The state there.
   */
  state(seconds: number): IHumanQuinticSegmentState;
}
