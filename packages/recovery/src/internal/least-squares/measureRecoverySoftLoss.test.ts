import assert from "node:assert/strict";
import { test } from "vitest";

import { measureRecoverySoftLoss } from "./measureRecoverySoftLoss";

test("turns from a square into a line at its scale", (): void => {
  // The residual 3 at the scale 4 has the hypotenuse 5 / 4.
  const { cost, weight } = measureRecoverySoftLoss(3, 4);
  assert.ok(Math.abs(cost - 4) <= 8 * Number.EPSILON, `${cost}`);
  assert.ok(Math.abs(weight * weight - 4 / 5) <= 4 * Number.EPSILON, `${weight}`);
  assert.equal(measureRecoverySoftLoss(1e-9, 1).cost, 1e-18 / 2, "a small residual keeps its square");
  assert.ok(Math.abs(measureRecoverySoftLoss(1e9, 1).cost / 1e9 - 1) <= 1e-8, "a large residual costs its length");
});
