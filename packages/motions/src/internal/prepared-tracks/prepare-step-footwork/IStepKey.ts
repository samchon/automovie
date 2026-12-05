import type { IAutoMovieMotionHumanPosture, IAutoMoviePose } from "@automovie/interface";

export interface IStepKey {
  type: "stop" | "pass";
  time: number;
  posture: IAutoMovieMotionHumanPosture;
  pose?: IAutoMoviePose;
}
