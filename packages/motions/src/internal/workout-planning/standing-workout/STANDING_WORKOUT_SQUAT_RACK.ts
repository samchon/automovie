import type {
  IAutoMovieMotionHumanJoints,
} from "@automovie/interface";

import { standingWorkoutArms } from "./standingWorkoutArms";

export const STANDING_WORKOUT_SQUAT_RACK: IAutoMovieMotionHumanJoints.Angles = standingWorkoutArms(
  [20, 60, 0],
  140,
);
