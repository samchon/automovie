import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

/**
 * A knot's second and its uncorrected and corrected postures.
 */
export interface IPair {
  time: number;
  before: IAutoMovieMotionHumanPosture;
  after: IAutoMovieMotionHumanPosture;
}
