import type {
  IAutoMovieMotionHumanVariation,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * An endpoint's scatter, with the variations it used.
 */
export interface IHumanReachVariationScattered {
  offset: IAutoMovieVector3;
  variations: readonly IAutoMovieMotionHumanVariation.IUse[];
}
