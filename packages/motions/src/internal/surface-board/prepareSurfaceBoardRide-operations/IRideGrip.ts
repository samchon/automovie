import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanMountRider,
} from "@automovie/interface";

/**
 * One riding hand and where it holds the support as the ride starts.
 */
export interface IRideGrip {
  /**
   * The holding hand.
   */
  side: AutoMovieHumanSide;

  /**
   * The held point, its normal and wrapped axis, world, at the ride's start.
   */
  grip: IAutoMovieMotionHumanMountRider.IHoldGrip;
}
