import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanExerciseKey,
} from "@automovie/interface";

import type { StandingWorkoutStep } from "./StandingWorkoutStep";

/** Entry pose and one ordered cycle of a standing workout. */
export interface IStandingWorkoutRow {
  approach: number;
  count: number;
  first: IAutoMovieMotionHumanExerciseKey.IKey;
  steps: readonly [StandingWorkoutStep, ...StandingWorkoutStep[]];
  feet?: readonly AutoMovieHumanSide[];
  point?: "ball";
  /** The limb whose dominant side works a row authored for the right; both sides work when absent. */
  working?: "hand" | "foot";
}
