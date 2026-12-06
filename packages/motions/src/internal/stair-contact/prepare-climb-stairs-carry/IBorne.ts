import type { IAutoMovieMotionHumanSupportCarry } from "@automovie/interface";

/**
 * A foot's plant, its ends ratios of the climb, and what carries it.
 */
export interface IBorne {
  start: number;
  end: number;
  onProp: boolean;
  carry: (
    ratio: number,
    now: IAutoMovieMotionHumanSupportCarry.ICarry,
  ) => IAutoMovieMotionHumanSupportCarry.ICarry;
}
