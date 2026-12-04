import { AutoMovieEngineRandom } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanSkill,
  IAutoMovieProficiency,
  IAutoMovieProficiencyContinuous,
  IAutoMovieProficiencyLevel,
  IAutoMovieRandom,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "node:test";

import { nclose } from "../../../../../test/src/features/internal/nclose";
import {
  throwsError,
} from "../../../../../test/src/features/internal/throwsError";
import { HumanSkill } from "./HumanSkill";

test("admits skill axes and produces repeatable independent draws", () => {
  const ROUNDING: number = 64 * Number.EPSILON * 4;

  const STREAM: IAutoMovieRandom =
    AutoMovieEngineRandom.createRandom("0000000000000000");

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

  const novice: IAutoMovieMotionHumanSkill = HumanSkill.resolve(
    { type: "level", level: "novice" },
    "take",
  );
  const trained: IAutoMovieMotionHumanSkill = HumanSkill.resolve(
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
    HumanSkill.resolve({ type: "continuous", p: 1 }, "take").axes.reaction === 1 &&
    throwsError((): unknown => HumanSkill.resolve({ type: "continuous", p: -0.25 }, "take")) &&
    throwsError((): unknown => HumanSkill.resolve({ type: "continuous", p: 1.25 }, "take")) &&
    throwsError(
      (): unknown =>
        HumanSkill.resolve({ type: "continuous", p: 0.5, axes: { timing: 1.25 } }, "take"),
      "timing",
    ) &&
    throwsError(
      (): unknown =>
        HumanSkill.resolve({ type: "continuous", p: 0.5, axes: { path: -0.25 } }, "take"),
      "path",
    ),
    "both ends of the overall and axis ranges are admitted",
  );
  assert.ok(
    nclose(HumanSkill.quantity(trained, "path", 10, 2), 8.75, ROUNDING),
    "the quarter axis eases a descending quantity to 8.75",
  );
  assert.ok(
    nclose(HumanSkill.prepareScatter(trained)(3, 0.5), 0.0645, ROUNDING),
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
  const explicitNamed: IAutoMovieMotionHumanSkill = HumanSkill.resolve(
    namedInput,
    "take",
  );
  const explicitContinuous: IAutoMovieMotionHumanSkill = HumanSkill.resolve(
    continuousInput,
    "take",
  );
  assert.ok(
    nclose(explicitNamed.p, 2 / 3, ROUNDING) &&
    nclose(explicitContinuous.p, 0.25, ROUNDING) &&
    nclose(explicitContinuous.axes.timing, 0, ROUNDING) &&
    nclose(explicitContinuous.axes.power, 1, ROUNDING) &&
    HumanSkill.AXES.every(
      (axis: IAutoMovieProficiency.Axis): boolean =>
        nclose(explicitNamed.axes[axis], trained.axes[axis], ROUNDING) &&
        nclose(
          explicitContinuous.axes[axis],
          axis === "timing" ? 0 : axis === "power" ? 1 : 0.25,
          ROUNDING,
        ),
    ),
    "tagged modes preserve the level and override precedence",
  );

  const draw: IAutoMovieRandom = HumanSkill.stream(
    trained,
    "A",
    "step",
    2,
    "timing",
  );
  const replay: IAutoMovieRandom = HumanSkill.stream(
    trained,
    "A",
    "step",
    2,
    "timing",
  );
  const keys: string[] = [
    draw.seed,
    HumanSkill.stream({ ...trained, seed: "other" }, "A", "step", 2, "timing")
      .seed,
    HumanSkill.stream(trained, "B", "step", 2, "timing").seed,
    HumanSkill.stream(trained, "A", "turn", 2, "timing").seed,
    HumanSkill.stream(trained, "A", "step", 3, "timing").seed,
    HumanSkill.stream(trained, "A", "step", 2, "path").seed,
    HumanSkill.series(trained, "A", "step", "timing").seed,
  ];
  assert.deepEqual(replay.block(7), draw.block(7), "replayed indexed draw");
  assert.deepEqual(new Set(keys).size, keys.length, "separate draw domains");

  const standard: number = -Math.sqrt(Math.log(4));
  assert.ok(
    nclose(HumanSkill.normal(indexed([0.25, 0.5, 0.5]), 1), standard, ROUNDING),
    "Box-Muller cosine keeps the sign and starts at the requested index",
  );
  assert.ok(
    nclose(
      HumanSkill.reaction(
        { mu: 0.3, sigma: 0.125, tau: 0.25 },
        indexed([0.75, 0.5, 0.5, 0.5]),
        1,
      ),
      0.3 + 0.125 * standard + 0.25 * Math.log(2),
      ROUNDING,
    ),
    "ex-Gaussian adds the separately indexed exponential",
  );
  assert.ok(
    nclose(
      HumanSkill.normal(indexed([0, 0]), 0),
      Math.sqrt(24 * Math.log(10)),
      ROUNDING,
    ),
    "the Box-Muller endpoint guard keeps a zero uniform draw bounded",
  );

  const jitter: (random: IAutoMovieRandom, duration: number) => number =
    HumanSkill.prepareJitter(novice);
  const variance: number = 0.025 ** 2 + 0.14 ** 2;
  assert.ok(
    nclose(
      jitter(indexed([0.5, 0.25]), 2),
      2 / Math.sqrt(1 + variance / 4),
      ROUNDING,
    ),
    "zero normal draw gives the log-normal median",
  );
  assert.equal(jitter(indexed([]), 0), 0, "a zero instant draws nothing");
});
