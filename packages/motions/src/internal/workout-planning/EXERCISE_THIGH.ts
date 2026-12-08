import type { IAutoMovieMotionHumanExercise } from "@automovie/interface";

/**
 * The thigh's angle from the horizontal at the bottom, degrees, by depth.
 */
export const EXERCISE_THIGH: Readonly<
  Record<IAutoMovieMotionHumanExercise.Depth, number>
> = {
  quarter: 60,
  half: 45,
  parallel: 0,
};
