import type { IAutoMovieMotionHumanWalkFoot } from "@automovie/interface";

import type { Distance } from "./Distance";

export interface IStaggerDorsalPlant extends IAutoMovieMotionHumanWalkFoot.IScheduled {
  swing?: never;
  distance: Distance;
}
