import type { IAutoMovieMotionHumanBase } from "@automovie/interface";

/**
 * One stance of a crossing and the duration of the move into it, seconds.
 */
export interface IStep {
  stance: IAutoMovieMotionHumanBase.IHangStance<string>;
  duration: number;
  /**
   * Whether the move keeps its duration under the manner (a speed bound).
   */
  fixed?: boolean;
}
