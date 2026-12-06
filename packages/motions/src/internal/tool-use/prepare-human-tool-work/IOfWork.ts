import type {
  IAutoMovieMotionHumanToolWork,
  IAutoMovieMotionTarget,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * The record of `IOfWork`'s site.
 */
export type IOfWork = {
  kind: IAutoMovieMotionHumanToolWork.Kind;
  on: IAutoMovieMotionTarget;
  forward: IAutoMovieVector3;
  length: number;
};
