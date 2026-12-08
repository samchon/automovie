import type { IAutoMovieMotionHumanBaseSwum } from "@automovie/interface";

import type { IHumanPlan } from "../action-preparation/IHumanPlan";

/** A straight swim's measure and its prepared stroke. */
export interface IPreparedSwimPath {
  measure: IAutoMovieMotionHumanBaseSwum;
  motion: IHumanPlan;
}
