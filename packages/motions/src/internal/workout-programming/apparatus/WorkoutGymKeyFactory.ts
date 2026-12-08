import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanExerciseKey,
} from "@automovie/interface";

/**
 * A key of the body's, built once the body is known.
 */
export type WorkoutGymKeyFactory = (
  body: IAutoMovieMotionHumanBody,
) => IAutoMovieMotionHumanExerciseKey.IKey;
