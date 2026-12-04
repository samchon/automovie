import type { IAutoMovieMotionClock, IAutoMovieMotionHumanVariation } from "@automovie/interface";

/** The prepared contact clock and the variation choices that timed it. */
export interface IHumanTouchClockContact extends IAutoMovieMotionClock {
  variations?: readonly IAutoMovieMotionHumanVariation.IUse[];
}
