import type { IAutoMovieMotionHumanTrunk } from "@automovie/interface";

import type { IHumanTrunkWithinHeldReach } from "./IHumanTrunkWithinHeldReach";

/** A goal, the reach it may use and, for a held prop, its wrist goal. */
export interface IHumanTrunkWithinWristGoal {
  lean: IAutoMovieMotionHumanTrunk.IWithinLean;
  reach: number;
  held?: IHumanTrunkWithinHeldReach;
}
