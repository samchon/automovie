import type {
  IAutoMovieMotionHumanExerciseKey,
} from "@automovie/interface";

import { standingWorkoutUpright } from "./standingWorkoutUpright";

export const STANDING_WORKOUT_TRICEPS_STRETCH: IAutoMovieMotionHumanExerciseKey.IKey = standingWorkoutUpright(
  {
    leftUpperArm: [150, 0, 0],
    leftLowerArm: [100, 0, 0],
    rightUpperArm: [170, 0, 0],
    rightLowerArm: [140, 0, 0],
  },
);
