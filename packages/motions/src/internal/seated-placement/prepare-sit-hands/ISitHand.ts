import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

/**
 * One hand and its seated flat shape.
 */
export interface ISitHand {
  side: AutoMovieHumanSide;
  flat: (
    posture: IAutoMovieMotionHumanPosture,
    ratio: number,
  ) => IAutoMovieMotionHumanPosture;
}
