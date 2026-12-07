import type {
  IAutoMovieMotionHumanExerciseKey,
  IAutoMovieMotionHumanWorkoutKind,
} from "@automovie/interface";

/**
 * Build a repetition step with separate departure and arrival cues.
 *
 * Duration and hold use seconds. The default hold is zero.
 */
export function createWorkoutStep(
  key: IAutoMovieMotionHumanExerciseKey.IKey,
  duration: number,
  leave: string,
  event: string,
  hold: number = 0,
): IAutoMovieMotionHumanWorkoutKind.IStep {
  return { key, duration: duration, hold, leave, event };
}
