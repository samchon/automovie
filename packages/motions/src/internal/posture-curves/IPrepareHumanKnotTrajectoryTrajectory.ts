import type { IHumanQuinticSegmentSegment } from "../../posture/internal/IHumanQuinticSegmentSegment";
import type { IHumanQuinticSegmentState } from "../../posture/internal/IHumanQuinticSegmentState";

/*
 * A prepared curve's pure reader.
 */
export interface IPrepareHumanKnotTrajectoryTrajectory {
  /*
   * The curve's start: the first arrival for a fixed timing, zero for an
   * optimal one.
   */
  start: number;

  /*
   * The `t` its last hold ends at.
   */
  end: number;

  /* The exact normalised coefficients of a single fixed-time piece without holds. */
  quintics?: readonly IHumanQuinticSegmentSegment[];

  /*
   * The position at `t`, the first knot's before the start and the last's
   * after the end.
   * Parameter t: The instant.
   * Returns: Each coordinate's position.
   */
  position(t: number): number[];

  /*
   * The position, velocity, acceleration and jerk at `t`, at rest before the
   * start, after the end and in a hold.
   * Parameter t: The instant.
   * Returns: The state there.
   */
  state(t: number): IHumanQuinticSegmentState;
}
