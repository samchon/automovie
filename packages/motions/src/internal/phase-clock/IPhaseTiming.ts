import type {
  IAutoMovieMotionClock,
  IAutoMovieMotionHumanVariation,
} from "@automovie/interface";

/** A clock and the variation reads its phases made. */
export interface IPhaseTiming {
  clock: IAutoMovieMotionClock;
  uses: readonly IAutoMovieMotionHumanVariation.IUse[];
}
