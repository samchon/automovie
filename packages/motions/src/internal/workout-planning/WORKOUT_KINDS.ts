import type {
  IAutoMovieMotionHumanWorkout,
  IAutoMovieMotionHumanWorkoutKind,
} from "@automovie/interface";

import { WORKOUT_BODYWEIGHT_ROWS } from "../workout-programming/rows/WORKOUT_BODYWEIGHT_ROWS";
import { WORKOUT_DANCE_ROWS } from "../workout-programming/rows/WORKOUT_DANCE_ROWS";
import { WORKOUT_EQUIPMENT_ROWS } from "../workout-programming/rows/WORKOUT_EQUIPMENT_ROWS";
import { WORKOUT_FLOOR_ROWS } from "../workout-programming/rows/WORKOUT_FLOOR_ROWS";
import { WORKOUT_HANGING_ROWS } from "../workout-programming/rows/WORKOUT_HANGING_ROWS";
import { WORKOUT_LYING_ROWS } from "../workout-programming/rows/WORKOUT_LYING_ROWS";
import { WORKOUT_POSE_ROWS } from "../workout-programming/rows/WORKOUT_POSE_ROWS";
import { WORKOUT_STANDING_ROWS } from "../workout-programming/rows/WORKOUT_STANDING_ROWS";
import { WORKOUT_GYM_ROWS } from "../workout-programming/rows/WORKOUT_GYM_ROWS";

/**
 * The exercises.
 */
export const WORKOUT_KINDS: Readonly<
  Record<IAutoMovieMotionHumanWorkout.Kind, IAutoMovieMotionHumanWorkoutKind>
> = {
  ...WORKOUT_FLOOR_ROWS,
  ...WORKOUT_EQUIPMENT_ROWS,
  ...WORKOUT_GYM_ROWS,
  ...WORKOUT_BODYWEIGHT_ROWS,
  ...WORKOUT_LYING_ROWS,
  ...WORKOUT_STANDING_ROWS,
  ...WORKOUT_POSE_ROWS,
  ...WORKOUT_HANGING_ROWS,
  ...WORKOUT_DANCE_ROWS,
};
