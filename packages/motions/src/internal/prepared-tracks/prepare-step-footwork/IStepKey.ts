import type {
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
} from "@automovie/interface";

/** A step key posture at a second, stopped or passing. */
export interface IStepKey {
  type: "stop" | "pass";
  time: number;
  posture: IAutoMovieMotionHumanPosture;
  pose?: IAutoMoviePose;
}
