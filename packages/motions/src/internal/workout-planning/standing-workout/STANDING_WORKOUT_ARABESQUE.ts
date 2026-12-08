import type {
  IAutoMovieMotionHumanExerciseKey,
} from "@automovie/interface";

import { standingWorkoutArms } from "./standingWorkoutArms";
import { standingWorkoutPitched } from "./standingWorkoutPitched";

export const STANDING_WORKOUT_ARABESQUE: IAutoMovieMotionHumanExerciseKey.IKey = standingWorkoutPitched(
  15,
  0,
  {
    ...standingWorkoutArms([60, 70, 0], 10),
    leftUpperLeg: [15, 0, 17.5],
    rightUpperLeg: [-40, 0, 35],
    rightFoot: [-30, 0, 0],
  },
);
