import type {
  IAutoMovieMotionHumanExerciseKey,
} from "@automovie/interface";

import { standingWorkoutArms } from "./standingWorkoutArms";
import { standingWorkoutUpright } from "./standingWorkoutUpright";

export const STANDING_WORKOUT_BLOCK_CHAMBER: IAutoMovieMotionHumanExerciseKey.IKey = standingWorkoutUpright(
  {
    ...standingWorkoutArms([-10, 5, 0], 90),
    rightUpperArm: [60, 0, 0],
    rightLowerArm: [140, 0, 0],
  },
);
