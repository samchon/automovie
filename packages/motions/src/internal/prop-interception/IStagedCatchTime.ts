import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

/** The authored capture second and its supporting posture reader. */
export interface IStagedCatchTime {
  time: number;
  posture(time: number): IAutoMovieMotionHumanPosture;
}
