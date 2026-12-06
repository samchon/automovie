import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { peak } from "./peak";

describe("peak", () => {
  test("finds an interior stationary peak", () => {
    // 4u(1 − u) peaks at u = 1/2 with value 1, and is 0 at both ends.
    assert.ok(Math.abs(peak([0, 4, -4]) - 1) < 1e-12);
  });

  test("takes the absolute value at an endpoint", () => {
    // 1 − 3u is −2 at u = 1, its largest magnitude on [0, 1].
    assert.equal(peak([1, -3]), 2);
  });

  test("reads a constant's magnitude", () => {
    assert.equal(peak([-0.5]), 0.5);
  });
});
