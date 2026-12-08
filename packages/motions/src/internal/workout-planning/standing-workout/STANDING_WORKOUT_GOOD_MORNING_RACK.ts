import type {
  IAutoMovieMotionHumanJoints,
} from "@automovie/interface";

import { standingWorkoutArms } from "./standingWorkoutArms";

export const STANDING_WORKOUT_GOOD_MORNING_RACK: IAutoMovieMotionHumanJoints.Angles = standingWorkoutArms(
  [20, 80, 0],
  140,
);
