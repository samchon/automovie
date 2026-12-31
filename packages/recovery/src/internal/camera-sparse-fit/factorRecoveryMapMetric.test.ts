import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { recoveryStereoChart } from "../test/recovery/recoveryStereoChart";
import { factorRecoveryMapMetric } from "./factorRecoveryMapMetric";

describe("factorRecoveryMapMetric", (): void => {
  /**
   * The original 2-by-2 coupled block has determinant 16. Allow 128 roundoffs at
   * magnitude 32 through QR and whitening, doubled for the final squared norm.
   */
  const METRIC_ROUNDING: number = 8192 * Number.EPSILON;
  const block: Parameters<typeof factorRecoveryMapMetric>[0][number] = {
    pointRows: [
      [2, 0, 0],
      [0, 4, 0],
      [0, 0, 8],
      [0, 0, 0],
    ],
    cameraRows: [[1], [0], [0], [2]],
    right: [0, 0, 0, 0],
  };

  test("preserves coupled quadratic lengths and offsets through whitening", (): void => {
    for (const damping of [0, 1]) {
      const measured = factorRecoveryMapMetric([block], recoveryStereoChart.minimumRatio, damping, recoveryStereoChart.budget);
      const row = measured.metric.whiten({ indices: [0, 1, 2, 3], values: [2, 4, 8, 16], offset: 7 });
      const squared: number = row.values.reduce((sum: number, value: number): number => sum + value ** 2, 0);
      assert.equal(row.offset, 7, "the covector offset survives whitening");
      assert.ok(Math.abs(squared - (damping === 0 ? 12 : 116 / 19)) <= METRIC_ROUNDING, "original physical inverse metric norm");
    }
  });

  test("reports the original block scales and keeps the covector indices", (): void => {
    const diagonal: Parameters<typeof factorRecoveryMapMetric>[0][number] = {
      cameraRows: [[0], [0], [0], [5]],
      pointRows: [[2, 0, 0], [0, 3, 0], [0, 0, 4], [0, 0, 0]],
      right: [4, 9, 16, 25],
    };
    const result = factorRecoveryMapMetric([diagonal], recoveryStereoChart.minimumRatio, 0, recoveryStereoChart.budget);
    assert.deepEqual([result.cameraScales, result.pointScales], [[5], [[2, 3, 4]]]);
    // The physical covector divided by its column scales is (1, 1, 1, 1).
    const row = result.metric.whiten({ indices: [0, 1, 2, 3], values: [5, 2, 3, 4], offset: 7 });
    assert.deepEqual([row.indices, row.offset], [[0, 1, 2, 3], 7]);
    assert.ok(Math.abs(Math.hypot(...row.values) - 2) <= METRIC_ROUNDING, "whitened length");
  });

  test("refuses when point elimination removes all camera evidence", (): void => {
    assert.throws(() => factorRecoveryMapMetric([{ ...block, cameraRows: [[1], [0], [0], [0]] }], recoveryStereoChart.minimumRatio, 1, recoveryStereoChart.budget));
  });
});
