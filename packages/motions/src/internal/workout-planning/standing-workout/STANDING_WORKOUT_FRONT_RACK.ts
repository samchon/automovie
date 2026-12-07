import type {
  IAutoMovieMotionHumanJoints,
} from "@automovie/interface";

import { standingWorkoutArms } from "./standingWorkoutArms";

export const STANDING_WORKOUT_FRONT_RACK: IAutoMovieMotionHumanJoints.Angles = standingWorkoutArms(
  [85, 5, 0],
  145,
);
