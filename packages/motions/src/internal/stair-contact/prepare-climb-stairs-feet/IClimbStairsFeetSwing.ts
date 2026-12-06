import type { IAutoMovieMotionHumanFoot } from "@automovie/interface";

/**
 * The swing between a foot's two placements, read at its ratio in [0, 1].
 */
export type IClimbStairsFeetSwing = (
  from: IAutoMovieMotionHumanFoot.IPlacement,
  to: IAutoMovieMotionHumanFoot.IPlacement,
) => (ratio: number) => IAutoMovieMotionHumanFoot.IPlacement;
