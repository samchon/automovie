import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { measureHumanReachMargin } from "./measureHumanReachMargin";

describe("measureHumanReachMargin", () => {
  test("takes a share of the segments' summed length", () => {
    assert.ok(Math.abs(measureHumanReachMargin({ type: "share", share: 0.9 }, 0.3, 0.25) - 0.495) < 1e-15);
  });

  test("closes the triangle at the least flexion by the law of cosines", () => {
    // Straight: the sum; right angle: the hypotenuse; folded: the difference.
    assert.ok(Math.abs(measureHumanReachMargin({ type: "bend", least: 0 }, 0.3, 0.4) - 0.7) < 1e-15);
    assert.ok(Math.abs(measureHumanReachMargin({ type: "bend", least: 90 }, 0.3, 0.4) - 0.5) < 1e-15);
    assert.ok(Math.abs(measureHumanReachMargin({ type: "bend", least: 180 }, 0.3, 0.4) - 0.1) < 1e-15);
  });
});
