import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanWorkoutKind,
} from "@automovie/interface";

import { createWorkoutStep } from "../phase/createWorkoutStep";
import { WORKOUT_STANDING_ANKLES } from "../stance/WORKOUT_STANDING_ANKLES";
import { WORKOUT_STANDING_FEET } from "../stance/WORKOUT_STANDING_FEET";
import { standingKind } from "../stance/standingKind";
import type { WorkoutGymKeyFactory } from "./WorkoutGymKeyFactory";

/**
 * A standing kind on both feet whose repetition goes between two keys.
 */
export function createWorkoutGymPair(
  reps: number,
  low: readonly [WorkoutGymKeyFactory, number, string, string],
  high: readonly [WorkoutGymKeyFactory, number, string, string],
): IAutoMovieMotionHumanWorkoutKind {
  return standingKind(
    WORKOUT_STANDING_ANKLES,
    WORKOUT_STANDING_FEET,
    0.8,
    reps,
    (
      body: IAutoMovieMotionHumanBody,
    ): IAutoMovieMotionHumanWorkoutKind.IStep[] => [
      createWorkoutStep(low[0](body), low[1], low[2], low[3]),
      createWorkoutStep(high[0](body), high[1], high[2], high[3]),
    ],
  );
}
