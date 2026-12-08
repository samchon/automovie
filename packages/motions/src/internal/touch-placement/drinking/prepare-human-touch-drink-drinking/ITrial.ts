import type {
  IAutoMovieMotionHumanDrinkingArm,
  IAutoMovieMotionHumanTouchDrink,
} from "@automovie/interface";

/**
 * One lean's trial: what it drinks with, the least miss of the drinking arms it
 * tried and the nearest arm so far.
 */
export interface ITrial {
  found: IAutoMovieMotionHumanTouchDrink.IDrink | undefined;
  miss: number | undefined;
  kept: IAutoMovieMotionHumanDrinkingArm.INearest | undefined;
}
