import type {
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanPhases,
} from "@automovie/interface";

/**
 * A crossing's phases and stances.
 */
export interface IClock {
  phases: IAutoMovieMotionHumanPhases<string>;
  stances: IAutoMovieMotionHumanBase.IHangStance<string>[];
}
