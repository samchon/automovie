import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { humanSwordTimingPeak } from "./humanSwordTimingPeak";

describe("humanSwordTimingPeak", () => {
  // A minimum-jerk stroke of length L over unit time peaks at 1.875 L
  // (Flash and Hogan 1985).
  test("peaks at the minimum-jerk 1.875 L for a lone stroke", () => {
    assert.equal(humanSwordTimingPeak(0.8, 0), 1.875 * 0.8);
  });

  test("peaks at 1.875 L when the whole length is carried on the doubled clock", () => {
    assert.ok(Math.abs(humanSwordTimingPeak(0.8, 0.8) - 1.875 * 0.8) < 1e-12);
  });

  test("bounds a split stroke between its sampled midpoint sum and the summed peaks", () => {
    // Half carried: at u = 0.25 the slow half rates 30 u² (1 - u)², the fast half peaks.
    const length: number = 1;
    const slow: number = 30 * 0.25 ** 2 * 0.75 ** 2;
    const peak: number = humanSwordTimingPeak(length, length / 2);
    assert.ok(peak >= (length / 2) * (slow + 1.875) - 1e-12);
    assert.ok(peak <= length * 1.875 + 1e-12);
  });
});
