import { AutoMovieEngineRandom } from "@automovie/engine";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { train } from "./train";

test("starts at a third of the interval and spaces pulses within 30 % of it", () => {
  const keys = train(AutoMovieEngineRandom.createRandom("train"), 10, 1, 0.1, 0.25);
  const peaks: number[] = keys.filter(([, value]) => value === 1).map(([time]) => time - 0.1);
  assert.ok(Math.abs(peaks[0]! - 1 / 3) < 1e-12);
  for (let i: number = 1; i < peaks.length; ++i) {
    const gap: number = peaks[i]! - peaks[i - 1]!;
    assert.ok(gap >= 0.7 - 1e-12 && gap <= 1.3 + 1e-12, `gap ${gap}`);
  }
  // Each pulse peaks before the display ends.
  assert.ok(peaks.at(-1)! + 0.1 < 10);
});

test("keeps keys in time order with values between rest and the peak", () => {
  for (const seed of ["a", "b", "c"]) {
    const keys = train(AutoMovieEngineRandom.createRandom(seed), 6, 0.25, 0.1, 0.25);
    for (let i: number = 1; i < keys.length; ++i) assert.ok(keys[i]![0] > keys[i - 1]![0]);
    for (const [, value] of keys) assert.ok(value >= 0 && value <= 1);
  }
});

test("rises from where the previous pulse stands when it starts before that one falls", () => {
  // Pulses 0.25 s apart with a 0.35 s rise and fall overlap.
  const keys = train(AutoMovieEngineRandom.createRandom("overlap"), 3, 0.25, 0.1, 0.25);
  assert.deepEqual(keys[0], [0.25 / 3, 0]);
  // After the first, no pulse returns to rest before the next one rises.
  assert.equal(keys.slice(1, -1).filter(([, value]) => value === 0).length, 0);
});

test("draws the same keys from the same stream", () => {
  assert.deepEqual(
    train(AutoMovieEngineRandom.createRandom("same"), 6, 0.5, 0.1, 0.25),
    train(AutoMovieEngineRandom.createRandom("same"), 6, 0.5, 0.1, 0.25),
  );
});
