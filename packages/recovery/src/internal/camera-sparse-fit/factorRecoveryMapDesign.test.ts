import { recoveryStereoChart as chart } from "../../../../../tooling/test-runner/src/support/recovery/recoveryStereoChart";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { factorRecoveryMapDesign } from "./factorRecoveryMapDesign";

describe("factorRecoveryMapDesign", (): void => {
  /**
   * Orthogonal columns take one QR reduction and fewer than 64 rounded products
   * of magnitude at most 32.
   */
  const ORTHOGONAL_ROUNDING: number = 64 * 32 * Number.EPSILON;
  const design: number[][] = [
    [2, 0],
    [0, 4],
    [2, 0],
    [0, 4],
  ];
  const right: number[] = [6, 20, 6, 20];

  test("compresses an independent design to its column count", (): void => {
    const factor = factorRecoveryMapDesign(design, right, chart.minimumRatio, chart.budget);
    assert.deepEqual([factor.rows.length, factor.solveRows.length], [4, 2], "original and compressed row counts");
    // The column norms are √(2² + 2²) and √(4² + 4²).
    assert.ok(Math.abs(factor.scales[0]! - Math.sqrt(8)) <= ORTHOGONAL_ROUNDING, "first column norm");
    assert.ok(Math.abs(factor.scales[1]! - Math.sqrt(32)) <= ORTHOGONAL_ROUNDING, "second column norm");
    assert.ok(Math.abs(factor.designRatio - 1) <= ORTHOGONAL_ROUNDING, "normalized rank");
  });

  test("refuses an exhausted linear budget", (): void => {
    assert.throws(() => factorRecoveryMapDesign(design, right, chart.minimumRatio, { ...chart.budget, maxLinearEntries: 11 }));
  });
});
