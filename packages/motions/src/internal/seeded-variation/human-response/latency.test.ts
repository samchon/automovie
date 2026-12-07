import { AutoMovieEngineRandom } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanSkill,
  IAutoMovieRandom,
} from "@automovie/interface";

import { nclose } from "../../../../../../test/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { resolve as humanSkillResolve } from "../../striking-timing/human-skill/resolve";
import { latency } from "./latency";

const ROUNDING: number = 32 * Number.EPSILON;

describe("latency", () => {
  const elite: IAutoMovieMotionHumanSkill = humanSkillResolve(
    { type: "continuous", p: 1 },
    "cue",
  );
  const source: IAutoMovieRandom = AutoMovieEngineRandom.createRandom(
    "0000000000000000",
  );

  test("subtracts the 0.05 s preparation lead for a warned cue and floors reactions at 0.1 s", () => {
    const centered: IAutoMovieRandom = {
      ...source,
      float: (index: number): number => [0.5, 0.25, 0][index]!,
    };
    const early: IAutoMovieRandom = {
      ...source,
      float: (index: number): number => [0.125, 0.5, 0][index]!,
    };
    // Elite heard reaction band median: mean 0.183 s with CV 0.207.
    const median: number = 0.183 * Math.exp(-Math.log(1 + 0.207 ** 2) / 2);
    assert.ok(
      nclose(latency(elite, centered, "reaction", false, undefined), median, ROUNDING),
    );
    assert.ok(
      nclose(
        latency(elite, centered, "reaction", true, undefined),
        median - 0.05,
        ROUNDING,
      ),
    );
    assert.ok(
      nclose(latency(elite, early, "reaction", true, undefined), 0.1, ROUNDING),
    );
  });

  test("draws an authored normal delay from index 0 and floors negative draws at zero", () => {
    const centered: IAutoMovieRandom = {
      ...source,
      float: (index: number): number => [0.5, 0.25][index]!,
    };
    const early: IAutoMovieRandom = {
      ...source,
      float: (index: number): number => [0.125, 0.5][index]!,
    };
    assert.ok(
      nclose(
        latency(elite, centered, { mean: 0.35, spread: 0.08 }, false, undefined),
        0.35,
        ROUNDING,
      ),
    );
    assert.equal(
      latency(elite, early, { mean: 0.01, spread: 0.125 }, true, undefined),
      0,
    );
  });
});
