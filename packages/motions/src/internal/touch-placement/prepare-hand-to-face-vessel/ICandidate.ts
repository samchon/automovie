import type { IAutoMovieMotionHumanTouchEffector } from "@automovie/interface";

import { prepareHumanTouchDrinkDrinking } from "../drinking/prepareHumanTouchDrinkDrinking";

/**
 * One side of the rim: its effector and the search that drinks with it.
 */
export interface ICandidate {
  effector: IAutoMovieMotionHumanTouchEffector.IEffector;
  drinking: ReturnType<typeof prepareHumanTouchDrinkDrinking>;
}
