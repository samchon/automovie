import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

/** A step-over key posture at a second, stopped or passing. */
export interface IKey {
  type: "stop" | "pass";
  time: number;
  posture: IAutoMovieMotionHumanPosture;
}
