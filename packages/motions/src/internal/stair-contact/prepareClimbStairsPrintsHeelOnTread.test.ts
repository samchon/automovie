import assert from "node:assert/strict";
import { describe, test } from "node:test";

import type { IClimbStairsPrintsRun } from "./IClimbStairsPrintsRun";
import { prepareClimbStairsPrintsHeelOnTread } from "./prepareClimbStairsPrintsHeelOnTread";

// Dyadic lengths keep every heel exact: treads start at 0.5, 0.75 and 1 m.
const FLIGHT: IClimbStairsPrintsRun = { first: 0.5, count: 3, tread: 0.25 };
const MARGIN: number = 0.0625;
const UP: number = 1;
const DOWN: number = -1;

describe("prepareClimbStairsPrintsHeelOnTread", () => {
  test("centres a sole that fits between both margins, whichever way it walks", () => {
    for (const sign of [UP, DOWN]) {
      // A sole of exactly the tread less both margins still fits.
      const exact = prepareClimbStairsPrintsHeelOnTread(FLIGHT, 0.125, MARGIN, sign);
      assert.deepEqual([1, 2].map(exact), [0.5625, 0.8125]);
      const short = prepareClimbStairsPrintsHeelOnTread(FLIGHT, 0.0625, MARGIN, sign);
      assert.deepEqual([1, 2].map(short), [0.59375, 0.84375]);
    }
  });

  test("keeps an overhanging heel a margin behind the tread's near edge going up", () => {
    const heel = prepareClimbStairsPrintsHeelOnTread(FLIGHT, 0.5, MARGIN, UP);
    assert.deepEqual([1, 2].map(heel), [0.4375, 0.6875]);
    // One rounding unit past the fit already overhangs.
    const over = prepareClimbStairsPrintsHeelOnTread(FLIGHT, 0.125 + 2 ** -20, MARGIN, UP);
    assert.equal(over(2), 0.6875);
  });

  test("puts an overhanging toe a margin past the tread's far edge going down", () => {
    const heel = prepareClimbStairsPrintsHeelOnTread(FLIGHT, 0.5, MARGIN, DOWN);
    assert.deepEqual([1, 2].map(heel), [0.3125, 0.5625]);
  });

  test("stands an overhanging sole a margin onto the last landing either way", () => {
    for (const sign of [UP, DOWN])
      assert.equal(prepareClimbStairsPrintsHeelOnTread(FLIGHT, 0.5, MARGIN, sign)(3), 1.0625);
  });
});
