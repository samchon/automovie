import { AutoMovieEngineRandom } from "@automovie/engine";
import type { IAutoMovieRandom } from "@automovie/interface";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { nclose } from "../../../../../../tooling/test-runner/src/support/numeric/nclose";
import { normal } from "./normal";
import { prepareJitter } from "./prepareJitter";
import { reaction } from "./reaction";
import { resolve } from "./resolve";

/** Binary64 rounding of log, sqrt, exp and cosine at these magnitudes. */
const ROUNDING: number = 256 * Number.EPSILON;

/**
 * A stream that answers only the listed draw indices and records each read,
 * so a test bounds both the values and the number of draws.
 */
function indexed(samples: readonly number[]): IAutoMovieRandom & { reads: number[] } {
  const reads: number[] = [];
  return {
    ...AutoMovieEngineRandom.createRandom("0000000000000000"),
    reads,
    float: (index: number): number => {
      const sample: number | undefined = samples[index];
      if (sample === undefined) throw new Error(`Unexpected draw ${index}`);
      reads.push(index);
      return sample;
    },
  };
}

test("draws a Box-Muller normal from two draws at the requested index", () => {
  // u = v = 1/2: sqrt(-2 ln 1/2) cos(pi) = -sqrt(ln 4).
  const random = indexed([0.25, 0.5, 0.5]);
  assert.ok(nclose(normal(random, 1), -Math.sqrt(Math.log(4)), ROUNDING));
  assert.deepEqual(random.reads, [1, 2]);
});

test("bounds a zero uniform draw at a trillionth", () => {
  // u = 0 reads as 1e-12: sqrt(-2 ln 1e-12) = sqrt(24 ln 10), at cos 0.
  assert.ok(nclose(normal(indexed([0, 0]), 0), Math.sqrt(24 * Math.log(10)), ROUNDING));
});

test("adds a separately drawn exponential to the reaction's normal", () => {
  // Draws 1 and 2 give the normal -sqrt(ln 4); draw 3 at 1/2 gives the
  // exponential tau ln 2.
  const random = indexed([0.75, 0.5, 0.5, 0.5]);
  assert.ok(
    nclose(
      reaction({ mu: 0.3, sigma: 0.125, tau: 0.25 }, random, 1),
      0.3 - 0.125 * Math.sqrt(Math.log(4)) + 0.25 * Math.log(2),
      ROUNDING,
    ),
  );
  assert.deepEqual([...random.reads].sort((a, b) => a - b), [1, 2, 3]);
});

test("jitters a duration log-normally about its median and leaves an instant", () => {
  // A novice's timing has a coefficient of variation of 7% and a motor floor
  // of 25 ms. A zero normal draw (v = 1/4) gives the median d / sqrt(1 + s²/d²).
  const jitter = prepareJitter(resolve({ type: "level", level: "novice" }, "take"));
  const sigma2: number = 0.025 ** 2 + (0.07 * 2) ** 2;
  assert.ok(nclose(jitter(indexed([0.5, 0.25]), 2), 2 / Math.sqrt(1 + sigma2 / 4), ROUNDING));
  const instant = indexed([]);
  assert.equal(jitter(instant, 0), 0);
  assert.deepEqual(instant.reads, []);
});
