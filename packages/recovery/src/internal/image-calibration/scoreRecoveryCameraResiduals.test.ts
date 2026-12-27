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

  test("snapshots both sides of a pixel boundary before reporting either quantile", (): void => {
    const inside = 1 - Number.EPSILON;
    const residuals = [inside, -(1 + Number.EPSILON), 1, 0, -0];
    const score = scoreRecoveryCameraResiduals(residuals, 1);
    residuals.fill(5);
    assert.deepEqual(score.indices, [0, 2, 3, 4]);
    assert.equal(score.p90Px, inside + (1 - inside) * (0.9 * 3 - 2));
    assert.equal(score.medianPx, inside / 2);
    assert.deepEqual(structuredClone(score), {
      indices: [0, 2, 3, 4], medianPx: inside / 2, p90Px: score.p90Px,
    });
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
