import type {
  IAutoMovieMotionHumanExerciseKey,
  IAutoMovieMotionHumanWorkoutKind,
} from "@automovie/interface";

/**
 * What the spans are built from.
 */
export interface IWorkoutSpanProps {
  /**
   * The exercise: whether it alternates sides and its way up.
   */
  kind: Pick<IAutoMovieMotionHumanWorkoutKind, "alternate" | "enter">;

  /**
   * The kind's route for this body and support.
   */
  route: readonly IAutoMovieMotionHumanWorkoutKind.IStep[];

  /**
   * Repetitions, a positive whole number.
   */
  reps: number;

  /**
   * Whether the body is left on its support.
   */
  stay: boolean;

  /**
   * The author's hold of a held key, seconds, when given.
   */
  hold: number | undefined;

  /**
   * The standing key the way down starts from and the way up returns to.
   */
  stood: IAutoMovieMotionHumanExerciseKey.IKey;

  /**
   * Seconds of the way down.
   */
  setup: number;

  /**
   * Seconds of the closing settle, after the way up.
   */
  relax: number;
}
