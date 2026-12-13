import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IPreparedLimbGoal } from "./IPreparedLimbGoal";

/** A world-space target with an explicit wrist instead of a world attitude. */
export interface IClinicalLimbGoal extends Omit<IPreparedLimbGoal, "rotation"> {
  wrist: IAutoMovieVector3;
  rotation?: never;
}
