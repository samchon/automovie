import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

/** A posture with the revision it was read at. */
export interface ICachedPosture {
  revision: number;
  posture: IAutoMovieMotionHumanPosture;
}
