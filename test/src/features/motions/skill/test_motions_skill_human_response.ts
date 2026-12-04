import { AutoMovieEngineRandom } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanSkill,
  IAutoMovieRandom,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import {
  HumanResponse,
} from "../../../../../packages/motions/src/skill/internal/HumanResponse";
import {
  HumanSkill,
} from "../../../../../packages/motions/src/skill/internal/HumanSkill";
import { nclose } from "../../internal/nclose";

/** Binary64 rounding allowance for three distribution terms below one second. */
const ROUNDING: number = 32 * Number.EPSILON;

/**
 * Check how skill, cue lead and input kind affect response latency.
 *
 * Scenarios:
 *
 * 1. With a centred draw, read the heard band's median, 0.183 s ·
 *    exp(−σ² / 2) with σ = √ln(1 + 0.207²), and a prepared response 0.05 s
 *    shorter.
 * 2. Use the same early draw for a reaction and an authored wait. The
 *    reaction floors at 0.1 s and the authored wait at zero.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The cases specify clock units, lead and both distinct latency floors.
 * @evidence contracts/development/testing.md#behavioral-verification The latency resolver receives explicit fixture draws and the two supported input kinds.
 * @evidence contracts/development/testing.md#independent-expectations A uniform of one half is the zero of the truncated normal, so the log-normal gives its median, computed here from the band's mean and coefficient of variation; the 0.05 s lead subtracts directly. The lower bounds are supplied as literal expectations.
 */
export function test_motions_skill_human_response(): void {
  const elite: IAutoMovieMotionHumanSkill = HumanSkill.resolve(
    { type: "continuous", p: 1 },
    "cue",
  );
  const source: IAutoMovieRandom = AutoMovieEngineRandom.createRandom(
    "0000000000000000",
  );
  const centered: IAutoMovieRandom = {
    ...source,
    float: (index: number): number => [0.5, 0.25, 0][index]!,
  };
  const early: IAutoMovieRandom = {
    ...source,
    float: (index: number): number => [0.125, 0.5, 0][index]!,
  };
  const median: number = 0.183 * Math.exp(-Math.log(1 + 0.207 ** 2) / 2);
  TestValidator.predicate(
    "an announced cue contributes only its own preparation lead",
    nclose(
      HumanResponse.latency(elite, centered, "reaction", false, undefined),
      median,
      ROUNDING,
    ) &&
      nclose(
        HumanResponse.latency(elite, centered, "reaction", true, undefined),
        median - 0.05,
        ROUNDING,
      ),
  );
  TestValidator.predicate(
    "the reaction floor is 0.1 seconds and the authored delay floor is zero",
    nclose(
      HumanResponse.latency(elite, early, "reaction", true, undefined),
      0.1,
      ROUNDING,
    ) &&
      HumanResponse.latency(
        elite,
        early,
        { mean: 0.01, spread: 0.125 },
        true,
        undefined,
      ) === 0,
  );
}
