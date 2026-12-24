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
   * Bodies whose common weight stays over what bears them while the act lasts, with what they
   * hold. Empty where it may be lost, or where a statement of the author asks for it.
   */
  readonly balanced: readonly string[];
}
