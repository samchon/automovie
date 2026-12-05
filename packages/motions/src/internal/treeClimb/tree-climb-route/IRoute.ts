import type { IAutoMovieMotionHumanSupport } from "@automovie/interface";

import type { IHold as ITreeClimbRouteHold } from "./IHold";

/**
 * The expanded route.
 */
export interface IRoute {
  /**
   * The support stances.
   */
  stances: IAutoMovieMotionHumanSupport.IStance[];

  /**
   * Every staged hold, in the order the stances stage them.
   */
  staged: readonly ITreeClimbRouteHold[];
}
