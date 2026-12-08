import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanExerciseKey,
} from "@automovie/interface";

import { prepareExerciseKeyFrom } from "../../exercise-keys/prepareExerciseKeyFrom";
import type { WorkoutGymKeyFactory } from "./WorkoutGymKeyFactory";

/**
 * A key from the whole body's part and the limbs' angles, on the body it is
 * built for (`ExerciseKey.prepareFrom`).
 */
export function prepareWorkoutGymKey(trunk: IAutoMovieMotionHumanExerciseKey.ITrunk, both: IAutoMovieMotionHumanExerciseKey.ILimb): WorkoutGymKeyFactory {
  return (body: IAutoMovieMotionHumanBody): IAutoMovieMotionHumanExerciseKey.IKey =>
    prepareExerciseKeyFrom(body)(trunk, both);
}
