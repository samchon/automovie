import { recoveryStereoChart as chart } from "../../../../../test/src/support/recovery/recoveryStereoChart";
import { assert, describe, test } from "../../../../../test/src/support/unit";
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
      const measured = factorRecoveryMapMetric([block], chart.minimumRatio, damping, chart.budget);
      const row = measured.metric.whiten({ indices: [0, 1, 2, 3], values: [2, 4, 8, 16], offset: 7 });
      const squared: number = row.values.reduce((sum: number, value: number): number => sum + value ** 2, 0);
      assert.equal(row.offset, 7, "the covector offset survives whitening");
      assert.ok(Math.abs(squared - (damping === 0 ? 12 : 116 / 19)) <= METRIC_ROUNDING, "original physical inverse metric norm");
    }
  });

  test("refuses when point elimination removes all camera evidence", (): void => {
    assert.throws(() => factorRecoveryMapMetric([{ ...block, cameraRows: [[1], [0], [0], [0]] }], chart.minimumRatio, 1, chart.budget));
  });
});
