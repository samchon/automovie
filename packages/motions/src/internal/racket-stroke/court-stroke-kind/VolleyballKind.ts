import type { IAutoMovieMotionHumanBallSport } from "@automovie/interface";

/**
 * Volleyball cases owned by the court-stroke planner.
 */
export type VolleyballKind = Extract<
  IAutoMovieMotionHumanBallSport.Kind,
  `volleyball${string}`
>;
