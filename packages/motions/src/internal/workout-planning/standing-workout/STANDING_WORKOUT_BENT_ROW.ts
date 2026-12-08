import type {
  IAutoMovieMotionHumanJoints,
} from "@automovie/interface";

import { standingWorkoutLegs } from "./standingWorkoutLegs";

export const STANDING_WORKOUT_BENT_ROW: IAutoMovieMotionHumanJoints.Angles = standingWorkoutLegs(
  72,
  20,
  8,
);
