import type {
  AutoMovieHumanSide,
  IAutoMovieMotionManner,
} from "@automovie/interface";

/**
 * The record of `IContext`'s site.
 */
export type IContext = {
  side?: AutoMovieHumanSide;
  manner?: IAutoMovieMotionManner;
};
