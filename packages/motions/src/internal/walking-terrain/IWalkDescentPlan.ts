/*
 * The pelvis's descent onto a landing leg, scheduled ahead of the leg's own
 * claim.
 *
 * A swinging leg folds through mid-swing and asks nothing of the pelvis, then
 * straightens toward its heel strike and within a few hundredths of a second
 * asks the pelvis down by centimetres. Following that claim alone would start
 * the descent at the instant the leg runs out, at the leg's full rate. The
 * pelvis instead comes down from its mid-stance height to its double-support
 * one over the second half of single support (Perry and Burnfield): from
 * `START` of the swing it descends on a minimum-jerk profile (Flash and Hogan
 * 1985) to the largest lowering the leg will ask, arriving there at the instant
 * the leg asks it with the rate and the acceleration the leg's claim has there
 * (the engine's `carriedRate` and `carriedAcceleration`, mirrored in time), and
 * follows the leg's claim from then on. A leg near its full reach turns a
 * millimetre of slack into degrees of knee, so the slack the schedule leaves
 * has to close without a step in acceleration, which matching the value and the
 * rate alone would leave. The leg's own claim still holds wherever it exceeds
 * the schedule.
 */

/**
 * A swing's scheduled descent.
 */
export interface IWalkDescentPlan {
  /**
   * The share of the swing at which the schedule meets the leg's claim.
   */
  end: number;

  /**
   * The lowering the leg asks there, metres.
   */
  need: number;

  /**
   * That lowering's rate there, metres per share of the swing.
   */
  rate: number;

  /**
   * That lowering's acceleration there, metres per squared share of the
   * swing.
   */
  bend: number;
}
