import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { measureRecoveryEpipolarErrors } from "./measureRecoveryEpipolarErrors";

describe("measureRecoveryEpipolarErrors", (): void => {
  test("returns signed vertical disparity and its two-sided distance for a rectified pair", (): void => {
    // x₂ᵀ F x₁ = y₂ - y₁, and both epipolar lines have unit normal.
    const matrix: number[] = [0, 0, 0, 0, 0, 1, 0, -1, 0];
    const results = measureRecoveryEpipolarErrors(
      matrix,
      [[1, 2], [10, 4], [4, 8]],
      [[9, 5], [11, 2], [8, 8]],
    );
    assert.deepEqual(results, [
      { signedSampsonPx: 3 / Math.SQRT2, symmetricPointLinePx: 3 },
      { signedSampsonPx: -2 / Math.SQRT2, symmetricPointLinePx: 2 },
      { signedSampsonPx: 0, symmetricPointLinePx: 0 },
    ]);
  });

  test("signs a one-pixel disparity under the opposite orientation", (): void => {
    const [error] = measureRecoveryEpipolarErrors([0, 0, 0, 0, 0, -1, 0, 1, 0], [[0, 0]], [[0, 1]]);
    assert.ok(error !== null && error !== undefined);
    assert.ok(Math.abs(error.signedSampsonPx + Math.SQRT1_2) <= 1e-12);
    assert.equal(error.symmetricPointLinePx, 1);
  });

  test("retains the missing slot of a point whose epipolar line has no normal", (): void => {
    const matrix: number[] = [0, -1, 0, 1, 0, 0, 0, 0, 0];
    assert.deepEqual(
      measureRecoveryEpipolarErrors(matrix, [[0, 0], [1, 0]], [[1, 1], [2, 0]]),
      [null, { signedSampsonPx: 0, symmetricPointLinePx: 0 }],
    );
    assert.deepEqual(measureRecoveryEpipolarErrors(new Array<number>(9).fill(0), [[0, 0]], [[0, 1]]), [null], "no lines");
  });

  test("refuses unpaired points, malformed matrices, and NaN terms", (): void => {
    const matrix: number[] = [0, 0, 0, 0, 0, 1, 0, -1, 0];
    assert.throws(() => measureRecoveryEpipolarErrors(matrix, [[0, 0]], []), /paired points required/u);
    assert.throws(() => measureRecoveryEpipolarErrors(matrix, [], [[0, 0]]), /paired points required/u);
    assert.throws(() => measureRecoveryEpipolarErrors([0, 0, 0], [[0, 0]], [[0, 0]]), /3x3 epipolar matrix required/u);
    assert.deepEqual(measureRecoveryEpipolarErrors(matrix, [[Number.NaN, 0]], [[0, 1]]), [null]);
    assert.deepEqual(measureRecoveryEpipolarErrors([Number.NaN, 0, 0, 0, 0, 1, 0, -1, 0], [[1, 2]], [[9, 5]]), [null]);
  });
});
