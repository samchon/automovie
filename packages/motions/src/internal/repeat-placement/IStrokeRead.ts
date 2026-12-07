import type { HumanReachTrajectoryRead } from "../reach-placement/HumanReachTrajectoryRead";
import type { IAutoMovieMotionHumanDefault } from "@automovie/interface";

/**
 * The limb goal an arm stroke holds at a second, and the defaults it read.
 */
export interface IStrokeRead {
  read: HumanReachTrajectoryRead;
  uses: readonly IAutoMovieMotionHumanDefault.IUse[];
  rests?: readonly number[];
}
