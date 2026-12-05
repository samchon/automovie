import type { IAutoMovieMotionHumanBody, IAutoMovieMotionHumanExerciseKey } from "@automovie/interface";

import { prepareExerciseKeyFrom } from "../../exercise-keys/prepareExerciseKeyFrom";

/**
 * Lying on the back with the arms by the sides.
 */
export function prepareWorkoutSupineBodyweight(
  body: IAutoMovieMotionHumanBody,
): IAutoMovieMotionHumanExerciseKey.IKey {
  return prepareExerciseKeyFrom(body)(
    { pitch: -90 },
    { ankle: -20, elbow: 5 },
  );
}
