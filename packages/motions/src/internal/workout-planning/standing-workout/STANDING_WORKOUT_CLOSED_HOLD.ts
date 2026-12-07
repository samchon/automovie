import type {
  IAutoMovieMotionHumanExerciseKey,
} from "@automovie/interface";

import { standingWorkoutUpright } from "./standingWorkoutUpright";

export const STANDING_WORKOUT_CLOSED_HOLD: IAutoMovieMotionHumanExerciseKey.IKey = standingWorkoutUpright(
  {
    leftUpperArm: [60, 70, 0],
    leftLowerArm: [80, 0, 0],
    rightUpperArm: [70, 30, 0],
    rightLowerArm: [85, 0, 0],
  },
);
