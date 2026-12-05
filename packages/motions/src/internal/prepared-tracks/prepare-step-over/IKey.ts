import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

export interface IKey {
  type: "stop" | "pass";
  time: number;
  posture: IAutoMovieMotionHumanPosture;
}
