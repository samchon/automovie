import type {
  IAutoMovieMotionHumanPreparedJoint,
  IAutoMovieMotionHumanPreparedLimb,
} from "@automovie/interface";

export interface ISwipeTracks {
  arm: IAutoMovieMotionHumanPreparedLimb;
  fingers: readonly IAutoMovieMotionHumanPreparedJoint[];
}
