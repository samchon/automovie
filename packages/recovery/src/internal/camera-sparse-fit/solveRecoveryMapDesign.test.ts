import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { recoveryStereoChart } from "../test/recovery/recoveryStereoChart";
import { solveRecoveryMapDesign } from "./solveRecoveryMapDesign";

describe("solveRecoveryMapDesign", (): void => {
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

  test("scaled damping shrinks the identifiable original step", (): void => {
    // The undamped least-squares step is (3, 5); the gradient Jᵀr is (24, 160)
    // in original columns, of norm 20√2 after column scaling.
    for (const damping of [0, 3]) {
      const result = solveRecoveryMapDesign(design, right, recoveryStereoChart.minimumRatio, damping, recoveryStereoChart.budget);
      assert.ok(Math.abs(result.step[0] - 3 / (1 + damping)) <= ORTHOGONAL_ROUNDING, `x at ${damping}`);
      assert.ok(Math.abs(result.step[1] - 5 / (1 + damping)) <= ORTHOGONAL_ROUNDING, `y at ${damping}`);
      assert.ok(Math.abs(result.gradient - 20 * Math.SQRT2) <= ORTHOGONAL_ROUNDING, `gradient at ${damping}`);
      assert.ok(Math.abs(result.designRatio - 1) <= ORTHOGONAL_ROUNDING, `ratio at ${damping}`);
    }
  });

  test("refuses original collinearity and negative damping", (): void => {
    assert.throws(
      () => solveRecoveryMapDesign([[1, 2], [2, 4]], [1, 2], recoveryStereoChart.minimumRatio, 3, recoveryStereoChart.budget),
      /rank-degenerate local design/u,
      "damping cannot repair original collinearity",
    );
    assert.throws(() => solveRecoveryMapDesign(design, right, recoveryStereoChart.minimumRatio, -1, recoveryStereoChart.budget), "negative damping");
    assert.throws(() => solveRecoveryMapDesign(design, right, recoveryStereoChart.minimumRatio, Number.NaN, recoveryStereoChart.budget), "NaN damping");
    assert.throws(() => solveRecoveryMapDesign(design, right, recoveryStereoChart.minimumRatio, Infinity, recoveryStereoChart.budget), "infinite damping");
  });
});
