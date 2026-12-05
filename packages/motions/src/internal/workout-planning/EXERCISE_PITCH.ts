import type { IAutoMovieMotionHumanExercise } from "@automovie/interface";

/**
 * The trunk's pitch at the bottom, degrees, by depth (provisional).
 */
export const EXERCISE_PITCH: Readonly<
  Record<IAutoMovieMotionHumanExercise.Depth, number>
> = {
  quarter: 15,
  half: 25,
  parallel: 40,
};
