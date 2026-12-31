import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { recoveryStereoChart } from "../test/recovery/recoveryStereoChart";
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
    const factor = factorRecoveryMapDesign(design, right, recoveryStereoChart.minimumRatio, recoveryStereoChart.budget);
    assert.deepEqual([factor.rows.length, factor.solveRows.length], [4, 2], "original and compressed row counts");
    // The column norms are √(2² + 2²) and √(4² + 4²).
    assert.ok(Math.abs(factor.scales[0]! - Math.sqrt(8)) <= ORTHOGONAL_ROUNDING, "first column norm");
    assert.ok(Math.abs(factor.scales[1]! - Math.sqrt(32)) <= ORTHOGONAL_ROUNDING, "second column norm");
    assert.ok(Math.abs(factor.designRatio - 1) <= ORTHOGONAL_ROUNDING, "normalized rank");
  });
});
