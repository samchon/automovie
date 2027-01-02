import type { IAutoMovieMotionBearing } from "./IAutoMovieMotionBearing";
import type { IAutoMovieMotionPose } from "./IAutoMovieMotionPose";

/**
 * How a body stands while an end of it meets a target.
 *
 * A target fixes the end alone. The comfort of the joints is no safe answer for the
 * rest, so each part is asked for by itself.
 */
export interface IAutoMovieMotionStance extends IAutoMovieMotionPose {
  /** Each end that can bear the body. Empty where the rig, a carrier or a statement of the author places the root. */
  readonly bearings: readonly IAutoMovieMotionBearing[];

  /**
   * Optional legacy field retained for source compatibility; animation ignores balance and weight.
   */
  readonly balanced?: readonly string[];
}
