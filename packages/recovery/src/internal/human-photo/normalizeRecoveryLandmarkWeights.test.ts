import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { normalizeRecoveryLandmarkWeights } from "./normalizeRecoveryLandmarkWeights";

describe("normalizeRecoveryLandmarkWeights", (): void => {
  // The box of these landmarks has sides of 30 and 40 pixels, so its diagonal
  // is 50, and an error of 2 percent of it is one pixel.
  const points2d: Float64Array = new Float64Array([10, 20, 40, 20, 10, 60, 40, 60, 25, 40]);
  const weights: Float64Array = new Float64Array([1, 4, 16, 64, 16]);

  test("gives the inverse variance of each landmark in pixels", (): void => {
    const inverse = normalizeRecoveryLandmarkWeights({ points2d, weights, relativeError: 0.02, power: 1 });
    assert.ok(inverse.success);
    assert.equal(inverse.value.validCount, 5);
    assert.equal(inverse.value.diagSq, 2500);
    assert.ok(Math.abs(inverse.value.errorPx - 1) <= 1e-15);
    // The middle score is 16 and stands for one pixel.
    [1 / 16, 1 / 4, 1, 4, 1].forEach((expected: number, i: number): void =>
      assert.ok(Math.abs(inverse.value.normalized[i]! - expected) <= 1e-13 * expected));
    const equal = normalizeRecoveryLandmarkWeights({ points2d, weights, relativeError: 0.02, power: 0 });
    assert.ok(equal.success);
    for (const weight of equal.value.normalized) assert.ok(Math.abs(weight - 1) <= 1e-13);
  });

  test("does not depend on the unit of the scores and follows the size of the picture", (): void => {
    const base = normalizeRecoveryLandmarkWeights({ points2d, weights, relativeError: 0.02, power: 0.25 });
    const rescored = normalizeRecoveryLandmarkWeights({
      points2d, weights: weights.map((weight: number): number => weight * 1e6), relativeError: 0.02, power: 0.25,
    });
    const doubled = normalizeRecoveryLandmarkWeights({
      points2d: points2d.map((value: number): number => 2 * value), weights, relativeError: 0.02, power: 0.25,
    });
    assert.ok(base.success && rescored.success && doubled.success);
    base.value.normalized.forEach((weight: number, i: number): void => {
      assert.ok(Math.abs(rescored.value.normalized[i]! - weight) <= 1e-12 * weight);
      // Twice the error in pixels is a quarter of the weight.
      assert.ok(Math.abs(4 * doubled.value.normalized[i]! - weight) <= 1e-12 * weight);
    });
  });

  test("weighs the largest and the smallest scores and leaves zeros out", (): void => {
    const result = normalizeRecoveryLandmarkWeights({
      points2d: new Float64Array([0, 0, 100, 0, 900, 900, 50, 0]),
      weights: new Float64Array([1e308, 1e308, 0, Number.MIN_VALUE]),
      relativeError: 0.01,
      power: 0,
    });
    assert.ok(result.success);
    assert.equal(result.value.validCount, 3);
    // The landmark that was left out does not widen the box.
    assert.equal(result.value.diagSq, 10_000);
    [1, 1, 0, 1].forEach((expected: number, i: number): void =>
      assert.ok(Math.abs(result.value.normalized[i]! - expected) <= 1e-12));
  });

  test("rejects unusable active coordinates and unrepresentable active scores with findings", (): void => {
    const badPoint = normalizeRecoveryLandmarkWeights({
      points2d: new Float64Array([0, 0, Number.NaN, 0, 2, 0]),
      weights: new Float64Array([1, 1, 1]), relativeError: 0.01, power: 1,
    });
    assert.ok(!badPoint.success);
    assert.equal(badPoint.errors[0]?.path, "$input.points2d");
    assert.equal(badPoint.errors[0]?.value.termination, "singular");
    assert.deepEqual([...badPoint.value.normalized], [0, 0, 0]);
    const infinitePoint = normalizeRecoveryLandmarkWeights({
      points2d: new Float64Array([0, 0, Infinity, 0, 2, 0]),
      weights: new Float64Array([1, 1, 1]), relativeError: 0.01, power: 1,
    });
    assert.ok(!infinitePoint.success);
    assert.equal(infinitePoint.errors[0]?.path, "$input.points2d");
    assert.deepEqual([...infinitePoint.value.normalized], [0, 0, 0]);
    const badScore = normalizeRecoveryLandmarkWeights({
      points2d: new Float64Array([0, 0, 2, 0, 4, 0]),
      weights: new Float64Array([1, Infinity, 2]), relativeError: 0.01, power: 1,
    });
    assert.ok(!badScore.success);
    assert.equal(badScore.errors[0]?.path, "$input.weights[1]");
    assert.deepEqual([...badScore.value.normalized], [0, 0, 0]);
    const unorderedScore = normalizeRecoveryLandmarkWeights({
      points2d: new Float64Array([0, 0, 2, 0, 4, 0]),
      weights: new Float64Array([1, Number.NaN, 1]), relativeError: 0.01, power: 1,
    });
    assert.ok(!unorderedScore.success);
    assert.equal(unorderedScore.errors[0]?.path, "$input.weights[1]");
    assert.equal(unorderedScore.errors[0]?.value.termination, "invalidInput");
    assert.deepEqual([...unorderedScore.value.normalized], [0, 0, 0]);
    // Omitted nonpositive scores never read or widen the active coordinate box.
    const omitted = normalizeRecoveryLandmarkWeights({
      points2d: new Float64Array([0, 0, Number.NaN, Number.NaN, 4, 0]),
      weights: new Float64Array([1, 0, 2]), relativeError: 0.01, power: 1,
    });
    assert.ok(omitted.success);
    assert.equal(omitted.value.validCount, 2);
    assert.equal(omitted.value.diagSq, 16);
  });

  test("stays undecided without landmarks, without a size or without an error", (): void => {
    const empty = normalizeRecoveryLandmarkWeights({
      points2d: new Float64Array([0, 0, 10, 10]), weights: new Float64Array(2), relativeError: 0.01, power: 1,
    });
    assert.ok(!empty.success);
    assert.equal(empty.errors[0]?.value.termination, "missingEvidence");
    const collapsed = normalizeRecoveryLandmarkWeights({
      points2d: new Float64Array([50, 50, 50, 50]), weights: new Float64Array([1, 2]), relativeError: 0.01, power: 1,
    });
    assert.ok(!collapsed.success);
    assert.equal(collapsed.errors[0]?.value.termination, "singular");
    assert.deepEqual([...collapsed.value.normalized], [0, 0]);
    assert.equal(collapsed.value.degenerate, true);
    const unknown = normalizeRecoveryLandmarkWeights({ points2d, weights, relativeError: 0, power: 1 });
    assert.ok(!unknown.success);
    assert.equal(unknown.errors[0]?.value.termination, "invalidInput");
    const overflow = normalizeRecoveryLandmarkWeights({
      points2d: new Float64Array([0, 0, 1, 0, 2, 0]), weights: new Float64Array([1e-300, 1e-300, 1e300]), relativeError: 0.01, power: 1,
    });
    assert.ok(!overflow.success);
    assert.equal(overflow.errors[0]?.path, "$input.weights[2]");
    assert.deepEqual([...overflow.value.normalized], [0, 0, 0]);
  });
});
