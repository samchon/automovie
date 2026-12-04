import { AutoMovieEngineRandom } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanSkill,
  IAutoMovieProficiency,
  IAutoMovieProficiencyContinuous,
  IAutoMovieProficiencyLevel,
  IAutoMovieRandom,
} from "@automovie/interface";
import { assert } from "../../../../../../test/src/support/unit";

import { resolve as humanSkillResolve } from "./resolve";
import { quantity as humanSkillQuantity } from "./quantity";
import { prepareScatter as humanSkillPrepareScatter } from "./prepareScatter";
import { AXES as humanSkillAXES } from "./AXES";
import { stream as humanSkillStream } from "./stream";
import { series as humanSkillSeries } from "./series";
import { normal as humanSkillNormal } from "./normal";
import { reaction as humanSkillReaction } from "./reaction";
import { prepareJitter as humanSkillPrepareJitter } from "./prepareJitter";
import { nclose } from "../../../../../../test/src/features/internal/nclose";
import { throwsError } from "../../../../../../test/src/features/internal/throwsError";

/**
 * At the fixture magnitudes, allow 64 binary64 relative rounding units at 4
 * seconds for arithmetic and log, exp, sqrt and cosine evaluations. The closed
 * forms use exact powers of two or a single logarithm.
 */
const ROUNDING: number = 64 * Number.EPSILON * 4;

/** The indexed engine stream supplies unused members of the controlled draws. */
const STREAM: IAutoMovieRandom =
  AutoMovieEngineRandom.createRandom("0000000000000000");

export function test_motions_skill_human_skill(): void {
  const novice: IAutoMovieMotionHumanSkill = humanSkillResolve(
    { type: "level", level: "novice" },
    "take",
  );
  const trained: IAutoMovieMotionHumanSkill = humanSkillResolve(
    {
      type: "level",
      level: "trained",
      axes: { timing: 0, path: 0.25, power: 1 },
    },
    "take",
  );
  assert.deepEqual(
    trained,
    {
    p: 2 / 3,
    seed: "take",
    axes: {
        timing: 0,
        path: 0.25,
        balance: 2 / 3,
        guard: 2 / 3,
        power: 1,
        speed: 2 / 3,
        recovery: 2 / 3,
        reaction: 2 / 3,
        anticipation: 2 / 3,
        sequencing: 2 / 3,
    },
},
    "named skill fills each absent axis",
  );
  assert.ok(
    humanSkillResolve({ type: "continuous", p: 1 }, "take").axes.reaction === 1 &&
    throwsError((): unknown => humanSkillResolve({ type: "continuous", p: -0.25 }, "take")) &&
    throwsError((): unknown => humanSkillResolve({ type: "continuous", p: 1.25 }, "take")) &&
    throwsError((): unknown => humanSkillResolve({ type: "continuous", p: 0.5, axes: { timing: 1.25 } }, "take"), "timing") &&
    throwsError((): unknown => humanSkillResolve({ type: "continuous", p: 0.5, axes: { path: -0.25 } }, "take"), "path"),
    "both ends of the overall and axis ranges are admitted",
  );
  assert.ok(
    nclose(humanSkillQuantity(trained, "path", 10, 2), 8.75, ROUNDING),
    "the quarter axis eases a descending quantity to 8.75",
  );
  assert.ok(
    nclose(humanSkillPrepareScatter(trained)(3, 0.5), 0.0645, ROUNDING),
    "scatter scales with distance per second on the path axis",
  );

  const namedInput: IAutoMovieProficiencyLevel = {
    type: "level",
    level: "trained",
    axes: { timing: 0, path: 0.25, power: 1 },
  };
  const continuousInput: IAutoMovieProficiencyContinuous = {
    type: "continuous",
    p: 0.25,
    axes: { timing: 0, power: 1 },
  };
  const explicitNamed: IAutoMovieMotionHumanSkill = humanSkillResolve(
    namedInput,
    "take",
  );
  const explicitContinuous: IAutoMovieMotionHumanSkill = humanSkillResolve(
    continuousInput,
    "take",
  );
  assert.ok(
    nclose(explicitNamed.p, 2 / 3, ROUNDING) &&
    nclose(explicitContinuous.p, 0.25, ROUNDING) &&
    nclose(explicitContinuous.axes.timing, 0, ROUNDING) &&
    nclose(explicitContinuous.axes.power, 1, ROUNDING) &&
    humanSkillAXES.every((axis: IAutoMovieProficiency.Axis): boolean => nclose(explicitNamed.axes[axis], trained.axes[axis], ROUNDING) &&
        nclose(explicitContinuous.axes[axis], axis === "timing" ? 0 : axis === "power" ? 1 : 0.25, ROUNDING)),
    "tagged modes preserve the level and override precedence",
  );

  const draw: IAutoMovieRandom = humanSkillStream(
    trained,
    "A",
    "step",
    2,
    "timing",
  );
  const replay: IAutoMovieRandom = humanSkillStream(
    trained,
    "A",
    "step",
    2,
    "timing",
  );
  const keys: string[] = [
    draw.seed,
    humanSkillStream({ ...trained, seed: "other" }, "A", "step", 2, "timing")
      .seed,
    humanSkillStream(trained, "B", "step", 2, "timing").seed,
    humanSkillStream(trained, "A", "turn", 2, "timing").seed,
    humanSkillStream(trained, "A", "step", 3, "timing").seed,
    humanSkillStream(trained, "A", "step", 2, "path").seed,
    humanSkillSeries(trained, "A", "step", "timing").seed,
  ];
  assert.deepEqual(replay.block(7), draw.block(7), "replayed indexed draw");
  assert.deepEqual(new Set(keys).size, keys.length, "separate draw domains");

  const standard: number = -Math.sqrt(Math.log(4));
  assert.ok(
    nclose(humanSkillNormal(indexed([0.25, 0.5, 0.5]), 1), standard, ROUNDING),
    "Box-Muller cosine keeps the sign and starts at the requested index",
  );
  assert.ok(
    nclose(humanSkillReaction({ mu: 0.3, sigma: 0.125, tau: 0.25 }, indexed([0.75, 0.5, 0.5, 0.5]), 1), 0.3 + 0.125 * standard + 0.25 * Math.log(2), ROUNDING),
    "ex-Gaussian adds the separately indexed exponential",
  );
  assert.ok(
    nclose(humanSkillNormal(indexed([0, 0]), 0), Math.sqrt(24 * Math.log(10)), ROUNDING),
    "the Box-Muller endpoint guard keeps a zero uniform draw bounded",
  );

  const jitter: (random: IAutoMovieRandom, duration: number) => number =
    humanSkillPrepareJitter(novice);
  const variance: number = 0.025 ** 2 + 0.14 ** 2;
  assert.ok(
    nclose(jitter(indexed([0.5, 0.25]), 2), 2 / Math.sqrt(1 + variance / 4), ROUNDING),
    "zero normal draw gives the log-normal median",
  );
  assert.deepEqual(jitter(indexed([]), 0), 0, "a zero instant draws nothing");
}

/** Supply the exact fractions used in each independent distribution oracle. */
function indexed(samples: readonly number[]): IAutoMovieRandom {
  return {
    ...STREAM,
    float: (index: number): number => {
      const sample: number | undefined = samples[index];
      if (sample === undefined) throw new Error(`Unexpected draw ${index}`);
      return sample;
    },
  };
}
