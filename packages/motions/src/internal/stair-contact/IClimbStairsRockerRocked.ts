import type { IAutoMovieMotionHumanFoot } from "@automovie/interface";

/**
 * One stair foot's placed rotation and toe flexion relative to its asked sole.
 */
export interface IClimbStairsRockerRocked {
  /**
   * Ankle and sole orientation in world coordinates.
   */
  placement: IAutoMovieMotionHumanFoot.IPlacement;

  /**
   * Toe flexion replacing the heel rocker's pitch change, degrees.
   */
  flexion: number;
}
