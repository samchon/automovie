import { AutoMovieEngineRandom } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanSkill,
  IAutoMovieRandom,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "node:test";

import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { resolve as humanSkillResolve } from "../striking-timing/human-skill/resolve";
import { latency as humanResponseLatency } from "../seeded-variation/human-response/latency";

test(
  "accounts for a cue?s preparation lead and floors the remaining reaction time",
  () => {
    const ROUNDING: number = 32 * Number.EPSILON;

    const elite: IAutoMovieMotionHumanSkill = humanSkillResolve(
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
    assert.ok(
      nclose(
        humanResponseLatency(elite, centered, "reaction", false, undefined),
        median,
        ROUNDING,
      ) &&
      nclose(
        humanResponseLatency(elite, centered, "reaction", true, undefined),
        median - 0.05,
        ROUNDING,
      ),
      "an announced cue contributes only its own preparation lead",
    );
    assert.ok(
      nclose(
        humanResponseLatency(elite, early, "reaction", true, undefined),
        0.1,
        ROUNDING,
      ) &&
      humanResponseLatency(
        elite,
        early,
        { mean: 0.01, spread: 0.125 },
        true,
        undefined,
      ) === 0,
      "the reaction floor is 0.1 seconds and the authored delay floor is zero",
    );
  },
);
