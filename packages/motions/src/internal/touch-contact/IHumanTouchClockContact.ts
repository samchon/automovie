import type { IAutoMovieMotionClock, IAutoMovieMotionHumanVariation } from "@automovie/interface";

/**
 * Companion types of touchClock.
 */
/* The common contact clock and the variation choices that timed it. */
export interface IHumanTouchClockContact extends IAutoMovieMotionClock {
  variations?: readonly IAutoMovieMotionHumanVariation.IUse[];
}
