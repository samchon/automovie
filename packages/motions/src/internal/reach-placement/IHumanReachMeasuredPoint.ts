import type {
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanReach,
} from "@automovie/interface";

/** A measurement and the defaults it read. */
export interface IHumanReachMeasuredPoint {
  measured: IAutoMovieMotionHumanReach.IMeasured;
  uses: readonly IAutoMovieMotionHumanDefault.IUse[];
}
