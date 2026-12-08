import type { IAutoMovieMotionHumanVariation } from "@automovie/interface";

/** A phase's seconds and the variation reads they made. */
export interface IPhaseTimingMeasured {
  duration: number;
  uses: readonly IAutoMovieMotionHumanVariation.IUse[];
}
