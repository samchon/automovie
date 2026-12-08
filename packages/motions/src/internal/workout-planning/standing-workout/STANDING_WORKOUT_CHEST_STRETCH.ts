import type {
  IAutoMovieMotionHumanExerciseKey,
} from "@automovie/interface";

import { standingWorkoutArms } from "./standingWorkoutArms";
import { standingWorkoutUpright } from "./standingWorkoutUpright";

export const STANDING_WORKOUT_CHEST_STRETCH: IAutoMovieMotionHumanExerciseKey.IKey = standingWorkoutUpright(
  {
    chest: [-10, 0, 0],
    ...standingWorkoutArms([-15, 90, 0], 3),
  },
);
