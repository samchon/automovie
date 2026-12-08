import type { IAutoMovieMotionHumanExerciseKey } from "@automovie/interface";

import { exerciseKeyStood } from "../../exercise-keys/exerciseKeyStood";
import type { WorkoutGymKeyFactory } from "./WorkoutGymKeyFactory";
import { prepareWorkoutGymKey } from "./prepareWorkoutGymKey";

/**
 * A squat's bottom: the trunk pitched, the knees bent over shanks that lean,
 * with the arms as given.
 */
export function prepareWorkoutGymSquat(
  pitch: number,
  knee: number,
  shank: number,
  arms: IAutoMovieMotionHumanExerciseKey.ILimb,
): WorkoutGymKeyFactory {
  return prepareWorkoutGymKey(
    { pitch, neck: -10 },
    { ...exerciseKeyStood(pitch, knee, shank), ...arms },
  );
}
