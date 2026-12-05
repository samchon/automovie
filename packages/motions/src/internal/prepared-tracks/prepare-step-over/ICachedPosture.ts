import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

export interface ICachedPosture {
  revision: number;
  posture: IAutoMovieMotionHumanPosture;
}
