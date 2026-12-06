import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { risen } from "./risen";

describe("risen", () => {
  test("covers half the peak-speed distance over a whole rise", () => {
    assert.equal(risen(0), 0);
    assert.equal(risen(1), 0.5);
    // u⁴ (5/2 − 3u + u²) at u = 1/2 is 1/16 · 5/4 = 5/64.
    assert.equal(risen(0.5), 5 / 64);
  });

  test("grows at the minimum-jerk speed 10u³ − 15u⁴ + 6u⁵", () => {
    const h: number = 1e-6;
    for (const u of [0.1, 0.3, 0.6, 0.9]) {
      const rate: number = (risen(u + h) - risen(u - h)) / (2 * h);
      assert.ok(Math.abs(rate - (10 * u ** 3 - 15 * u ** 4 + 6 * u ** 5)) < 1e-8, `${u}`);
    }
  });

  test("holds its ends outside the rise", () => {
    assert.equal(risen(-0.5), 0);
    assert.equal(risen(1.5), 0.5);
  });
});
