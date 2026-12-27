import assert from "node:assert/strict";
import { test } from "vitest";

import { RECOVERY_LEAST_SQUARES_RULES } from "../least-squares/RECOVERY_LEAST_SQUARES_RULES";
import { ruleRecoveryHypothesis } from "./ruleRecoveryHypothesis";

test("keeps full precision for a tie or full support and never coarsens the final policy", (): void => {
  assert.equal(ruleRecoveryHypothesis(1, 6, 9, 6), RECOVERY_LEAST_SQUARES_RULES);
  assert.equal(ruleRecoveryHypothesis(1, 9, 9, 5), RECOVERY_LEAST_SQUARES_RULES);
  assert.equal(ruleRecoveryHypothesis(1e-7, 6, 9, 5), RECOVERY_LEAST_SQUARES_RULES);
  const trial = ruleRecoveryHypothesis(1, 6, 9, 5);
  assert.deepEqual(trial, { ...RECOVERY_LEAST_SQUARES_RULES, step: 0.01 });
  // Two unit columns can both have first coordinate 0.8.
  const step = 0.007;
  assert.ok(Math.sqrt(2 * step * step) < trial.step);
  assert.ok(0.8 * step + 0.8 * step > trial.step);
  assert.equal(RECOVERY_LEAST_SQUARES_RULES.step, 1e-8);
});
