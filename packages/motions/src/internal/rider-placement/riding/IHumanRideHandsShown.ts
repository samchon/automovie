import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
} from "@automovie/interface";

/**
 * Where a law is entered with hands already holding: the pose displayed
 * there, the hands that hold in it and the posture the law before wrote.
 */
export interface IHumanRideHandsShown {
  /**
   * The pose displayed where the plan begins.
   */
  pose: IAutoMoviePose;

  /**
   * The hands that hold in it.
   */
  holding: readonly AutoMovieHumanSide[];

  /**
   * The posture the law before wrote there, whose arm goals asked the holding
   * hands' turns.
   */
  posture: IAutoMovieMotionHumanPosture;
}
