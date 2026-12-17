import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanQuantity,
  IAutoMovieMotionHumanVariation,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { beforeAll, test } from "vitest";

import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { readMotionFinding } from "../test/motions/readMotionFinding";
import { requireMotionValue } from "../test/motions/requireMotionValue";
import type { IHumanQuantitySettled } from "./IHumanQuantitySettled";
import { settleHumanQuantity } from "./settleHumanQuantity";

const SOURCE: IAutoMovieMotionHumanDefault.ISource = {
  type: "provisional",
  missing: "a measured quantity",
};
const FAULTS: IAutoMovieMotionHumanVariation.IDiscipline = {
  name: "test",
  ranges: [],
  faults: [
    { key: "always", weight: range("always.weight", 0.4) },
    { key: "never", weight: range("never.weight", 0.4), chance: range("never.chance", 0) },
  ],
};

/** The same quantity at every skill. */
function range(key: string, value: number): IAutoMovieMotionHumanVariation.IRange {
  return { key, novice: value, elite: value, unit: "", source: SOURCE };
}

let read: (seed: string) => IAutoMovieMotionHumanActionContext;
beforeAll(async (): Promise<void> => {
  const body = await humanFixtureBody("m-average");
  read = (seed: string): IAutoMovieMotionHumanActionContext =>
    motionActionContext(body, {}, { seed });
});

function settle(
  quantity: IAutoMovieMotionHumanQuantity,
  seed: string = "unit",
): IHumanQuantitySettled {
  return requireMotionValue(settleHumanQuantity(read(seed), "q", quantity));
}

test("takes the stated part of a quantity and reports what it read", () => {
  const ranged = { type: "range", range: range("hold", 2) } as const;
  assert.equal(settle(ranged).value, 2);
  assert.equal(settle({ ...ranged, share: 0.25 }).value, 0.5);
  assert.deepEqual(settle({ ...ranged, share: 0.25 }).uses, [
    { key: "hold", value: 2, source: SOURCE },
  ]);
  const given = { type: "default", key: "drive.turn" } as const;
  const whole: IHumanQuantitySettled = settle(given);
  assert.equal(settle({ ...given, share: 3 }).value, 3 * whole.value);
  assert.equal(whole.uses[0]!.key, "drive.turn");
  for (const quantity of [ranged, given])
    assert.equal(
      readMotionFinding(settleHumanQuantity(read("unit"), "q", { ...quantity, share: 0 })).axis,
      "q.share",
    );
});

test("draws within what is declared, the same for the same seed", () => {
  const between = {
    type: "between", key: "pause", minimum: 1.6, maximum: 2.1, source: SOURCE,
  } as const;
  const choice = {
    type: "choice",
    key: "nods",
    options: [{ value: 1, weight: 1 }, { value: 2, weight: 3 }],
    source: SOURCE,
  } as const;
  const seeds: readonly string[] = Array.from({ length: 40 }, (_, i): string => `s${i}`);
  const pauses: readonly number[] = seeds.map((seed) => settle(between, seed).value);
  const nods: readonly number[] = seeds.map((seed) => settle(choice, seed).value);
  assert.ok(pauses.every((value) => value >= 1.6 && value <= 2.1));
  assert.deepEqual(new Set(nods), new Set([1, 2]));
  assert.ok(new Set(pauses).size > 1);
  assert.deepEqual(pauses, seeds.map((seed) => settle(between, seed).value));
});

test("misses a scattered number within its bound, and not at all without a deviation", () => {
  const thrown = {
    type: "scattered", key: "angle", value: 40, deviation: 3, bound: 2,
  } as const;
  const angles: readonly number[] = Array.from(
    { length: 60 },
    (_, i): number => settle(thrown, `s${i}`).value,
  );
  assert.ok(angles.every((value) => Math.abs(value - 40) <= 2 + 1e-12));
  assert.ok(angles.some((value) => value > 40) && angles.some((value) => value < 40));
  assert.equal(settle({ ...thrown, deviation: 0 }).value, 40);
  assert.equal(
    settle({ ...thrown, deviation: { type: "range", range: range("spread", 0) } }).value,
    40,
  );
});

test("shows a fault by its weight and chance, and refuses one the discipline lacks", () => {
  const fault = { type: "fault", discipline: FAULTS } as const;
  for (const seed of ["a", "b", "c"]) {
    assert.equal(settle({ ...fault, key: "always" }, seed).value, 0.4);
    assert.equal(settle({ ...fault, key: "never" }, seed).value, 0);
  }
  assert.equal(
    readMotionFinding(settleHumanQuantity(read("a"), "q", { ...fault, key: "other" })).axis,
    "q.key",
  );
});

test("refuses a default that holds no number", () => {
  assert.equal(
    readMotionFinding(settleHumanQuantity(read("a"), "q", { type: "default", key: "reach.recourse" })).axis,
    "q.key",
  );
});
