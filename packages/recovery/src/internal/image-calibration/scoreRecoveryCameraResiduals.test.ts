import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { scoreRecoveryCameraResiduals } from "./scoreRecoveryCameraResiduals";

describe("scoreRecoveryCameraResiduals", (): void => {
  test("includes threshold equality and interpolates magnitude quantiles without reordering indices", (): void => {
    const score = scoreRecoveryCameraResiduals([-4, null, 2, -5, -1], 4);
    assert.deepEqual(score.indices, [0, 2, 4]);
    assert.equal(score.medianPx, 2);
    assert.ok(Math.abs(score.p90Px! - 3.6) <= 1e-14);
  });

  test("selects inliers and reports their absolute quantiles", (): void => {
    const score = scoreRecoveryCameraResiduals([0.5, -3, null, 1, -2, 4], 3);
    assert.deepEqual(score.indices, [0, 1, 3, 4]);
    assert.ok(Math.abs(score.medianPx! - 1.5) <= 1e-15);
    assert.ok(Math.abs(score.p90Px! - 2.7) <= 1e-15);
  });

  test("reports no support, and keeps exact residuals alone at a threshold of zero", (): void => {
    assert.deepEqual(scoreRecoveryCameraResiduals([null, -2], 1), { indices: [], medianPx: null, p90Px: null });
    assert.deepEqual(scoreRecoveryCameraResiduals([5, null], 3), { indices: [], medianPx: null, p90Px: null });
    assert.deepEqual(scoreRecoveryCameraResiduals([1, 0], 0), { indices: [1], medianPx: 0, p90Px: 0 });
    assert.deepEqual(scoreRecoveryCameraResiduals([1, 0], -1), { indices: [], medianPx: null, p90Px: null });
  });
});
