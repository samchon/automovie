import type { IAutoMovieMotionHumanExerciseKey } from "@automovie/interface";

/**
 * One span of the plan: from an instant, between two keys.
 */
export interface IWorkoutSpan {
  /**
   * The instant that opens the span.
   */
  from: string;

  /**
   * The key at its start.
   */
  a: IAutoMovieMotionHumanExerciseKey.IKey;

  /**
   * The key at its end.
   */
  b: IAutoMovieMotionHumanExerciseKey.IKey;
}
