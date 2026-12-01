import type {
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
} from "@automovie/interface";

/*
 * One subject at one second, evaluated once and read by every consumer.
 */
export interface IHumanFrame {
  /* Film seconds. */
  seconds: number;

  /* The evaluated posture, every joint written. */
  posture: IAutoMovieMotionHumanPosture;

  /* The same posture as a pose. */
  pose: IAutoMoviePose;
}
