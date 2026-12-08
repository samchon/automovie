import type {
  IAutoMovieMotionHumanVariation,
} from "@automovie/interface";

import type { StandingWorkoutStep } from "./StandingWorkoutStep";

/**
 * A row's legs with each moving leg's seconds as a range, so each repetition
 * takes its own trial of them.
 *
 * The row's seconds stay the nominal pace at every skill, since a workout's
 * tempo is prescribed rather than learned. A novice's repetitions stray 10 %
 * from it and an elite's 4 %, half of it the performer's own habit
 * (provisional). A held leg of zero seconds stays exactly zero.
 *
 * @param kind The row, which keys each leg's range.
 * @param steps The row's legs.
 * @returns The legs with ranged seconds.
 */
export function varyStandingWorkoutSteps(
  kind: string,
  steps: readonly [StandingWorkoutStep, ...StandingWorkoutStep[]],
): [StandingWorkoutStep, ...StandingWorkoutStep[]] {
  return steps.map(
    (step: StandingWorkoutStep): StandingWorkoutStep =>
      typeof step.seconds !== "number" || step.seconds === 0
        ? step
        : {
            ...step,
            seconds: {
              type: "range",
              range: {
                key: `workout.${kind}.${step.leave}`,
                novice: step.seconds,
                elite: step.seconds,
                unit: "s",
                axis: "timing",
                scatter: SCATTER,
                source: SOURCE,
              },
            },
          },
  ) as [StandingWorkoutStep, ...StandingWorkoutStep[]];
}

const SCATTER: readonly [number, number] = [0.1, 0.04];

const SOURCE: IAutoMovieMotionHumanVariation.IRange["source"] = {
  type: "provisional",
  missing:
    "the repetition-to-repetition spread of a leg's seconds in novice and trained lifters at a prescribed tempo",
};
