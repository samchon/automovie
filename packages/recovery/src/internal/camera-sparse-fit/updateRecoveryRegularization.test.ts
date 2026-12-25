import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { updateRecoveryRegularization } from "./updateRecoveryRegularization";

describe("updateRecoveryRegularization", (): void => {
  function close(actual: number, expected: number): boolean {
    return Math.abs(actual - expected) <= 1e-15;
  }

  test("scales damping from agreement", (): void => {
    const full = updateRecoveryRegularization(3, 4, 4);
    assert.equal(full.reason, "accepted-agreement", "agreement accepted");
    assert.ok(close(full.factor!, 1 / 3) && close(full.damping, 1), "full agreement");
    const half = updateRecoveryRegularization(3, 1, 2);
    assert.ok(close(half.ratio!, 0.5) && close(half.factor!, 1) && close(half.damping, 3), "half agreement");
    const poor = updateRecoveryRegularization(3, 0.25, 1);
    assert.ok(close(poor.factor!, 9 / 8) && close(poor.damping, 27 / 8), "poor agreement");
  });

  test("reports the whole accepted update", (): void => {
    // Agreement at ratio one takes Ceres' reciprocal radius factor of 1/3.
    assert.deepEqual(updateRecoveryRegularization(12, 10, 10), {
      supported: true,
      reason: "accepted-agreement",
      previousDamping: 12,
      damping: 4,
      actualDecrease: 10,
      predictedDecrease: 10,
      ratio: 1,
      factor: 1 / 3,
    });
  });

  test("keeps damping for a ratio or product it cannot represent", (): void => {
    const ratio = updateRecoveryRegularization(3, Number.MAX_VALUE, Number.MIN_VALUE);
    assert.deepEqual([ratio.supported, ratio.reason, ratio.damping], [false, "ratio-unsupported", 3], "an infinite ratio");
    const tiny = updateRecoveryRegularization(Number.MIN_VALUE, 1, 1);
    assert.deepEqual([tiny.supported, tiny.reason, tiny.damping], [false, "damping-unsupported", Number.MIN_VALUE], "an underflowing damping");
    const rising = updateRecoveryRegularization(3, -1, 1);
    assert.deepEqual([rising.supported, rising.reason], [false, "decrease-unsupported"], "an actual increase");
  });

  test("retains damping without a prediction and refuses zero, infinite, or NaN inputs", (): void => {
    const missing = updateRecoveryRegularization(3, 1, null);
    assert.equal(missing.supported, false, "no prediction");
    assert.equal(missing.damping, 3, "damping kept");
    assert.throws(() => updateRecoveryRegularization(0, 1, 1), "zero damping");
    assert.throws(() => updateRecoveryRegularization(Number.NaN, 1, 1), "NaN damping");
    assert.throws(() => updateRecoveryRegularization(Infinity, 1, 1), "infinite damping");
    const nanActual = updateRecoveryRegularization(3, Number.NaN, 1);
    assert.deepEqual(
      [nanActual.supported, nanActual.reason, nanActual.damping, nanActual.actualDecrease],
      [false, "decrease-unsupported", 3, null],
      "NaN actual decrease",
    );
    const nanPredicted = updateRecoveryRegularization(3, 1, Number.NaN);
    assert.deepEqual(
      [nanPredicted.supported, nanPredicted.reason, nanPredicted.damping, nanPredicted.predictedDecrease],
      [false, "decrease-unsupported", 3, null],
      "NaN predicted decrease",
    );
  });
});
