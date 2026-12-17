import type {
  IAutoMovieMotionHumanBase,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * The frame offsets of one rope line.
 */
export interface IOn {
  /**
   * A hold on the line at a point, its normal (world, unit) the direction
   * the contact presses from.
   */
  at(
    point: IAutoMovieVector3,
    normal: IAutoMovieVector3,
  ): IAutoMovieMotionHumanBase.IHoldTarget;
}
