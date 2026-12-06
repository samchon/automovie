import type { IHumanQuinticSegmentSegment } from "./quintic/IHumanQuinticSegmentSegment";
import type { IHumanQuinticSegmentState } from "./quintic/IHumanQuinticSegmentState";

/**
 * One interval of a prepared curve's timeline: a hold at a knot, a piece through
 * knots at given seconds, or a piece timed by TOPP-RA.
 */
export interface IPrepareHumanKnotTrajectorySpan {
  /** The exact segments of a fixed timing piece. */
  quintics?: readonly IHumanQuinticSegmentSegment[];

  /**
   * Its first second.
   */
  start: number;

  /**
   * Its position and state at a second of the curve.
   */
  position: (t: number) => number[];
  state: (t: number) => IHumanQuinticSegmentState;
}
