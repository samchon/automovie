import type {
  IAutoMovieMotionFrameTargetWorld,
  IAutoMovieMotionHumanVariation,
  IAutoMovieSuperposeMinimumJerk,
  IAutoMovieVector3,
} from "@automovie/interface";

export interface IHumanTrackedStrike {
  target: IAutoMovieMotionFrameTargetWorld;
  corrections: readonly IAutoMovieSuperposeMinimumJerk.IUnit[];
  displacement(): IAutoMovieVector3;
  variations: readonly IAutoMovieMotionHumanVariation.IUse[];
}
