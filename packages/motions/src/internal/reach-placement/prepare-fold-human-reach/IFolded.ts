import type { IAutoMovieMotionHumanDefault } from "@automovie/interface";

import type { HumanReachTrajectoryRead } from "../HumanReachTrajectoryRead";

/**
 * A middle-joint goal's read and the default it used.
 */
export interface IFolded {
  read: HumanReachTrajectoryRead;
  uses: readonly IAutoMovieMotionHumanDefault.IUse[];
}
