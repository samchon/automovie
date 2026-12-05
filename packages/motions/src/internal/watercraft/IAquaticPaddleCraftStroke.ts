import type {
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

/** The bound craft support and its paddling posture reader. */
export interface IAquaticPaddleCraftStroke {
  /**
   * Both hands grip the same independently posed paddle prop.
   */
  hands: IAutoMovieMotionHumanContactWindow[];
  /**
   * Action seconds to establish the grips before the first catch.
   */
  lead: number;
  /**
   * Current hull-bearing pose and both fitted anatomical grip goals.
   */
  posture(
    shape: IAutoMovieMotionHumanPosture,
    t: number,
  ): IAutoMovieMotionHumanPosture;
}
