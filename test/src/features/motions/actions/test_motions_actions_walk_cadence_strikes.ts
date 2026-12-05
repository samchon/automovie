import { AutoMovieEngineRandom } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanWalkCadence,
  IAutoMovieRandom,
  IAutoMovieScheduleCue,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import type {
  IWalkCadenceContext,
} from "../../../../../packages/motions/src/internal/walk-cadence/IWalkCadenceContext";
import {
  walkCadenceStrikes,
} from "../../../../../packages/motions/src/internal/walk-cadence/walkCadenceStrikes";
import { nclose } from "../../internal/nclose";
import { throwsError } from "../../internal/throwsError";
import { resolve as humanSkillResolve } from "../../../../../packages/motions/src/internal/striking-timing/human-skill/resolve";

/**
 * The closed-form recurrence and two log-normal transformations stay below 16
 * s. Sixty-four binary64 rounding units at 16 s bound the comparison.
 */
const ROUNDING: number = 64 * Number.EPSILON * 16;

/**
 * Advance film-time footfalls by the phase-correction model's closed form.
 *
 * Scenarios:
 *
 * 1. The first left foot names beat 1, so the leading right foot names beat 0. An
 *    unrelated cue leaves the regular period unchanged. With gain 0.7, the
 *    second and third phase errors are 0.3 A + d and 0.09 A + 1.3 d, where d is
 *    the constant median timer deviation.
 * 2. After the last beat, the walk keeps its planned half-second intervals. A gait
 *    that cannot match a much slower beat is refused.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Beat-locked footfalls reduce phase error, keep their pace beyond the last beat, and refuse excessive stretch.
 * @evidence contracts/development/testing.md#behavioral-verification Calls cadence preparation on a timed left/right pattern with an unrelated cue, then on a track that requires an excessive slowdown.
 * @evidence contracts/development/testing.md#independent-expectations The gain-0.7 recurrence gives the next two phase errors independently. Planned half-second intervals resume beyond the track and a one-second beat exceeds the permitted stretch.
 */
export function test_motions_actions_walk_cadence_strikes(): void {
  const random: IAutoMovieRandom =
    AutoMovieEngineRandom.createRandom("0000000000000000");
  const centered: IAutoMovieRandom = {
    ...random,
    float: (index: number): number => (index === 0 ? 0.5 : 0.25),
  };
  const context: IWalkCadenceContext = {
    attributes: { discipline: 1 },
    offset: 10.1,
    skill: humanSkillResolve({ type: "level", level: "elite" }, "pace"),
    random: (): IAutoMovieRandom => centered,
    cue: (): readonly IAutoMovieScheduleCue[] => [
      { name: "beat", time: 10 },
      { name: "accent", time: 10.25 },
      { name: "beat", time: 10.5 },
      { name: "beat", time: 11 },
    ],
  };
  const strikes: IAutoMovieMotionHumanWalkCadence.IStrikesStrikes = [
    { side: "right", time: 0 },
    { side: "left", time: 0.5 },
    { side: "right", time: 1 },
    { side: "left", time: 1.5 },
  ];
  const cadence: IAutoMovieMotionHumanWalkCadence.ICadence = {
    cue: "pulse",
    foot: "left",
    index: 1,
  };
  const actual: number[] | null = walkCadenceStrikes(context, cadence, strikes);
  const variance: number = 0.01 ** 2 + 0.0125 ** 2;
  const deviation: number = 0.5 / Math.sqrt(1 + variance / 0.25) - 0.5;
  const expected: readonly number[] = [
    10.1,
    10.53 + deviation,
    11.009 + 1.3 * deviation,
    11.509 + 1.3 * deviation,
  ];
  TestValidator.predicate(
    "the regular beats reduce the asynchrony and later intervals keep their own tempo",
    actual !== null &&
      actual.length === expected.length &&
      actual.every((t: number, index: number): boolean =>
        nclose(t, expected[index]!, ROUNDING),
      ),
  );
  TestValidator.predicate(
    "a beat every second exceeds the gait's allowed stretch",
    throwsError(
      (): unknown =>
        walkCadenceStrikes(
          {
            ...context,
            cue: (): readonly IAutoMovieScheduleCue[] => [
              { name: "beat", time: 10 },
              { name: "beat", time: 11 },
              { name: "beat", time: 12 },
            ],
          },
          cadence,
          strikes,
        ),
      "cadence",
    ),
  );
}
