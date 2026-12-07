import type {
  IAutoMovieMotionHumanJoints,
} from "@automovie/interface";

import { standingWorkoutArms } from "./standingWorkoutArms";

export const STANDING_WORKOUT_ROCK_ARMS: IAutoMovieMotionHumanJoints.Angles = standingWorkoutArms(
  [20, 15, 0],
  70,
);
