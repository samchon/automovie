import type { IAutoMovieMotionHumanPhases, IAutoMovieMotionHumanBase } from "@automovie/interface";

/**
 * A crossing's phases and stances.
 */
export interface IClock {
  phases: IAutoMovieMotionHumanPhases<string>;
  stances: IAutoMovieMotionHumanBase.IHangStance<string>[];
}
