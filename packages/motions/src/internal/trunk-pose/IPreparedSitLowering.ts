import type {
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { SitPosture } from "./SitPosture";

export interface IPreparedSitLowering {
  terminal(goal: IAutoMovieVector3): IAutoMovieMotionHumanPosture;
  prepare(goal: IAutoMovieVector3): SitPosture;
}
