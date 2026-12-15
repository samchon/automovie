import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareToolWorkPhase } from "./prepareToolWorkPhase";

test("a circular stroke starts and ends at rest without shifting contact cues", () => {
  const phase = prepareToolWorkPhase(1, 3, 1, 0.5, true);
  for (const t of [3, 2, 1, 0, 4]) assert.equal(phase(t), 0.5);
  for (const t of [2.5, 1.5]) assert.equal(phase(t), 0);
  const h = 1e-6;
  assert.ok((phase(1 + h) - phase(1)) / h < 1e-5);
  assert.ok((phase(3) - phase(3 - h)) / h < 1e-5);
  for (const t of [1.5, 2.5]) {
    assert.ok(Math.abs((1 - phase(t - h)) / h - 1) < 1e-5);
    assert.ok(Math.abs(phase(t + h) / h - 1) < 1e-5);
  }
  const linear = prepareToolWorkPhase(1, 3, 1, 0.5);
  assert.equal(linear(1.25), 0.75);
  assert.equal(phase(1.25), 0.6875);
  assert.equal(phase(2.75), 0.3125);
});
