import type { IAutoMovieMotionHumanPosture, IAutoMovieMotionHumanArmTarget, IAutoMovieMotionHumanHand } from "@automovie/interface";

/**
 * The record of `IPrepareMovingResult`'s site.
 */
export type IPrepareMovingResult = {
  target: (
    posture: IAutoMovieMotionHumanPosture,
    ratio: number,
  ) => IAutoMovieMotionHumanArmTarget.ITarget;
  wrist: (
    posture: IAutoMovieMotionHumanPosture,
    ratio: number,
  ) => IAutoMovieMotionHumanHand.IWrist;
};
