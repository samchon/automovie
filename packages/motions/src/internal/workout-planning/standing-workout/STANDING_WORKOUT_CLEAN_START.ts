import type {
  IAutoMovieMotionHumanExerciseKey,
} from "@automovie/interface";

import { standingWorkoutArms } from "./standingWorkoutArms";
import { standingWorkoutLegs } from "./standingWorkoutLegs";
import { standingWorkoutPitched } from "./standingWorkoutPitched";

export const STANDING_WORKOUT_CLEAN_START: IAutoMovieMotionHumanExerciseKey.IKey =
  standingWorkoutPitched(65, 0, {
    ...standingWorkoutLegs(115, 75, 25),
    ...standingWorkoutArms([65, 0, 0], 3),
  });
