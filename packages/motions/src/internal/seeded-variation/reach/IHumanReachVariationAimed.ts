import type {
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanVariation,
} from "@automovie/interface";

/**
 * An aimed move's progress, with the defaults and the variations it used.
 */
export interface IHumanReachVariationAimed {
  progress: (ratio: number) => number;
  uses: readonly IAutoMovieMotionHumanDefault.IUse[];
  variations: readonly IAutoMovieMotionHumanVariation.IUse[];
}
