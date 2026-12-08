import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanExerciseKey,
} from "@automovie/interface";

import { prepareExerciseKeyFrom } from "../../exercise-keys/prepareExerciseKeyFrom";
import { WORKOUT_HANGING_ELBOW_ANGLE } from "./WORKOUT_HANGING_ELBOW_ANGLE";
import { WORKOUT_HANGING_SHOULDER_ANGLE } from "./WORKOUT_HANGING_SHOULDER_ANGLE";
import { readWorkoutHangingGrip } from "./readWorkoutHangingGrip";

/**
 * Hanging at the arms' length, the hands the free grip apart (`grip`).
 */
export function prepareWorkoutHangKey(
  body: IAutoMovieMotionHumanBody,
): IAutoMovieMotionHumanExerciseKey.IKey {
  return prepareExerciseKeyFrom(body)(
    {},
    {
      shoulder: WORKOUT_HANGING_SHOULDER_ANGLE,
      raise: readWorkoutHangingGrip(body),
      elbow: WORKOUT_HANGING_ELBOW_ANGLE,
    },
  );
}
