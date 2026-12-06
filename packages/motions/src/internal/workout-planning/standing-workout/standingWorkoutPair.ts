import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanExerciseKey,
} from "@automovie/interface";

import type { StandingWorkoutStep } from "./StandingWorkoutStep";
import type { IStandingWorkoutRow } from "./IStandingWorkoutRow";

/** State the first beat and the two arrivals of a reciprocating row. */
export function standingWorkoutPair(
  approach: number,
  count: number,
  first: IAutoMovieMotionHumanExerciseKey.IKey,
  travel: StandingWorkoutStep,
  back: Omit<StandingWorkoutStep, "key">,
  feet?: readonly AutoMovieHumanSide[],
): IStandingWorkoutRow {
  return {
    approach,
    count,
    first,
    steps: [travel, { ...back, key: first }],
    ...(feet === undefined ? {} : { feet }),
  };
}
