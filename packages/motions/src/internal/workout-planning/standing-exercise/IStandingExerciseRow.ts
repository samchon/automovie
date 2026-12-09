import type {
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanExerciseKey,
} from "@automovie/interface";

import type { StandingWorkoutStep } from "../standing-workout/StandingWorkoutStep";

/** One standing exercise's repetition, the feet's support and its balance. */
export interface IStandingExerciseRow {
  /** One repetition's legs, the first leaving at `eccentricStart`. */
  steps: [StandingWorkoutStep, ...StandingWorkoutStep[]];

  /**
   * The key an even repetition reaches in place of an odd one's, for a row
   * that alternates its sides; the same key when absent.
   */
  alternate?: (
    key: IAutoMovieMotionHumanExerciseKey.IKey,
  ) => IAutoMovieMotionHumanExerciseKey.IKey;

  /** Every support of the feet over the whole repeated clock. */
  contacts: IAutoMovieMotionHumanBase.ISupportContact<string>[];

  /** Whether the fit keeps the body over its bearing feet. */
  balance: "static" | "free";
}
