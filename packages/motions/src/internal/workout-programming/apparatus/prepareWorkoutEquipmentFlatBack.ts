import type { IAutoMovieMotionHumanBody, IAutoMovieMotionHumanPosture } from "@automovie/interface";

import { exerciseKeyPosed } from "../../exercise-keys/exerciseKeyPosed";
import { prepareExerciseKeyFrom } from "../../exercise-keys/prepareExerciseKeyFrom";

/**
 * The body lying flat on its back, its root at the origin, heading along
 * `+Z`.
 */
export function prepareWorkoutEquipmentFlatBack(
  body: IAutoMovieMotionHumanBody,
): IAutoMovieMotionHumanPosture {
  return exerciseKeyPosed(
    prepareExerciseKeyFrom(body)({ pitch: -90 }, {}),
    0,
  );
}
