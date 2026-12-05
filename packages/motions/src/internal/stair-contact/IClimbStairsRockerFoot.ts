import type { IAutoMovieMotionHumanFoot } from "@automovie/interface";

import type { ReadClimbStairsRocker } from "./ReadClimbStairsRocker";

/**
 * One stair foot's rockers.
 */
export interface IClimbStairsRockerFoot {
  /**
   * The rocker on each print, in the prints' order.
   */
  prints: readonly ReadClimbStairsRocker[];

  /**
   * The rocker at a swinging placement.
   */
  swinging: (
    placement: IAutoMovieMotionHumanFoot.IPlacement,
  ) => ReadClimbStairsRocker;
}
