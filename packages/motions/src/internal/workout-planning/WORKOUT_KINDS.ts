import type {
  IAutoMovieMotionHumanWorkout,
  IAutoMovieMotionHumanWorkoutKind,
} from "@automovie/interface";

import { WorkoutFloor } from "../../exercise/workout/WorkoutFloor";
import { WorkoutEquipment } from "../../exercise/workout/WorkoutEquipment";
import { WorkoutGym } from "../../exercise/workout/WorkoutGym";
import { WorkoutBodyweight } from "../../exercise/workout/WorkoutBodyweight";
import { WorkoutLying } from "../../exercise/workout/WorkoutLying";
import { WorkoutStanding } from "../../exercise/workout/WorkoutStanding";
import { WorkoutPoses } from "../../exercise/workout/WorkoutPoses";
import { WorkoutHanging } from "../../exercise/workout/WorkoutHanging";
import { WorkoutDance } from "../../exercise/workout/WorkoutDance";

/**
 * The exercises.
 */
export const WORKOUT_KINDS: Readonly<
  Record<IAutoMovieMotionHumanWorkout.Kind, IAutoMovieMotionHumanWorkoutKind>
> = {
  ...WorkoutFloor.KINDS,
  ...WorkoutEquipment.KINDS,
  ...WorkoutGym.KINDS,
  ...WorkoutBodyweight.KINDS,
  ...WorkoutLying.KINDS,
  ...WorkoutStanding.KINDS,
  ...WorkoutPoses.KINDS,
  ...WorkoutHanging.KINDS,
  ...WorkoutDance.KINDS,
};
