import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { walkPaceIntegral } from "./walkPaceIntegral";

test("integrates the smooth step to half the ramp, symmetric about its middle", () => {
  assert.equal(walkPaceIntegral(0), 0);
  assert.equal(walkPaceIntegral(1), 0.5);
  // 10u³ − 15u⁴ + 6u⁵ is odd about (½, ½), so its integral to ½ is
  // 2.5/16 − 3/32 + 1/64 = 5/64.
  assert.equal(walkPaceIntegral(0.5), 5 / 64);
  for (const u of [0.1, 0.3, 0.45])
    assert.ok(Math.abs(walkPaceIntegral(1 - u) - (0.5 - u + walkPaceIntegral(u))) <= 1e-15);
});
