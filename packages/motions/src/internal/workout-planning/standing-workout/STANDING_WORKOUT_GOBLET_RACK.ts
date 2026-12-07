import type {
  IAutoMovieMotionHumanJoints,
} from "@automovie/interface";

import { standingWorkoutArms } from "./standingWorkoutArms";

export const STANDING_WORKOUT_GOBLET_RACK: IAutoMovieMotionHumanJoints.Angles = standingWorkoutArms(
  [35, 5, 0],
  135,
);
