import type {
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanStrikingHeld,
} from "@automovie/interface";

/**
 * The record of `IPrepareMovingPlaced`'s site.
 */
export type IPrepareMovingPlaced = {
  hand: IAutoMovieMotionHumanStrikingHeld.IHandFrame;
  wrist: IAutoMovieMotionHumanHand.IWrist;
};
