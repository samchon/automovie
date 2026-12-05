import { assert, describe, test } from "../../../../../test/src/support/unit";
import { measureRecoveryEpipolarErrors } from "./measureRecoveryEpipolarErrors";
import { measureRecoveryHomographyErrors } from "./measureRecoveryHomographyErrors";
import { scoreRecoveryCameraResiduals } from "./scoreRecoveryCameraResiduals";

describe("camera projection residuals", (): void => {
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
    assert.throws(
      () => measureRecoveryEpipolarErrors(matrix, [[0, 0]], []),
      /paired points required/u,
    );
  });

  test("retains the missing slot of a point whose epipolar line has no normal", (): void => {
    const matrix: number[] = [0, -1, 0, 1, 0, 0, 0, 0, 0];
    assert.deepEqual(
      measureRecoveryEpipolarErrors(matrix, [[0, 0], [1, 0]], [[1, 1], [2, 0]]),
      [null, { signedSampsonPx: 0, symmetricPointLinePx: 0 }],
    );
  });

  test("measures forward and backward transfers in their own pixel grids", (): void => {
    const model = {
      matrix: [2, 0, 4, 0, 2, 6, 0, 0, 1],
      inverse: [0.5, 0, -2, 0, 0.5, -3, 0, 0, 1],
    };
    const residuals: (number | null)[] = measureRecoveryHomographyErrors(
      model,
      [[1, 2], [3, 4]],
      [[6, 10], [14, 14]],
    );
    assert.equal(residuals[0], 0);
    // The forward error is four pixels, and the backward error is two.
    assert.ok(Math.abs(residuals[1]! - Math.sqrt(10)) <= 1e-14);
    assert.throws(
      () => measureRecoveryHomographyErrors(model, [[0, 0]], []),
      /paired transfer points required/u,
    );
  });

  test("retains a null transfer at projective infinity", (): void => {
    const reciprocal: number[] = [0, 0, 1, 0, 1, 0, 1, 0, 0];
    assert.deepEqual(
      measureRecoveryHomographyErrors(
        { matrix: reciprocal, inverse: reciprocal },
        [[0, 3], [2, 4]],
        [[1, 3], [0.5, 2]],
      ),
      [null, 0],
    );
  });

  test("includes threshold equality and interpolates magnitude quantiles without reordering indices", (): void => {
    const score = scoreRecoveryCameraResiduals([-4, null, 2, -5, -1], 4);
    assert.deepEqual(score.indices, [0, 2, 4]);
    assert.equal(score.medianPx, 2);
    assert.ok(Math.abs(score.p90Px! - 3.6) <= 1e-14);
    assert.deepEqual(scoreRecoveryCameraResiduals([null, -2], 1), {
      indices: [], medianPx: null, p90Px: null,
    });
    assert.throws(() => scoreRecoveryCameraResiduals([], 0), /positive pixel threshold/u);
  });
});
