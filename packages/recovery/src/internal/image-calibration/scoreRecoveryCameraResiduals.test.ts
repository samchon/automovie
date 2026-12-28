import assert from "node:assert/strict";
import { describe, test, vi } from "vitest";
import { scoreRecoveryCameraResiduals } from "./scoreRecoveryCameraResiduals";

describe("scoreRecoveryCameraResiduals", (): void => {
  test("takes one magnitude and selects only the requested ranks on an owned snapshot", (): void => {
    const counts: number[][] = [];
    for (const size of [128, 256]) {
      for (const tied of [false, true]) {
        const values: number[] = Array.from({ length: size }, (_, i) =>
          -((i * 43) % (tied ? 5 : size)));
        const sorted = values.map(Math.abs).sort((a, b) => a - b);
        const expected = (share: number): number => {
          const at = share * (size - 1);
          const a = sorted[Math.floor(at)]!;
          return a + (sorted[Math.ceil(at)]! - a) * (at - Math.floor(at));
        };
        const abs = vi.spyOn(Math, "abs");
        const sort = vi.spyOn(Array.prototype, "sort");
        let median: number | null;
        let p90: number | null;
        try {
          const score = scoreRecoveryCameraResiduals(values, size);
          const before = sort.mock.calls.length;
          values.fill(99);
          if (tied) {
            p90 = score.p90Px;
            median = score.medianPx;
          } else {
            median = score.medianPx;
            p90 = score.p90Px;
          }
          counts.push([abs.mock.calls.length, before, sort.mock.calls.length]);
        } finally {
          sort.mockRestore();
          abs.mockRestore();
        }
        assert.equal(median, expected(0.5));
        assert.equal(p90, expected(0.9));
      }
    }
    assert.deepEqual(counts, [[128, 0, 0], [128, 0, 0], [256, 0, 0], [256, 0, 0]]);
  });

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
