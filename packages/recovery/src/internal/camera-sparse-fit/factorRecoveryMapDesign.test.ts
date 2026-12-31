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

  test("eliminates each private block in its own rows and keeps the normal equations", (): void => {
    // One shared column and two private ones: rows of a block use columns 0 and its offset.
    const local: number[][] = [[1, 1], [1, -1], [2, 1], [1, 2], [1, 2], [2, 1], [1, -1], [1, 1]];
    const targets: number[] = [3, 1, 4, 5, 2, 7, 1, 6];
    const offsets: number[] = [1, 1, 1, 1, 2, 2, 2, 2];
    const factor = factorRecoveryMapDesign(local, targets, recoveryStereoChart.minimumRatio, recoveryStereoChart.budget, {
      width: 3, shared: 1, offsets,
    });
    // Each block of four rows leaves a triangle of two rows.
    assert.deepEqual([factor.rows.length, factor.solveRows.length], [8, 4]);
    const normal = (rows: readonly (readonly number[])[], right: readonly number[]): number[] =>
      [0, 1, 2].flatMap((i) => [
        ...[0, 1, 2].map((j) => rows.reduce((sum, row) => sum + row[i]! * row[j]!, 0)),
        rows.reduce((sum, row, at) => sum + row[i]! * right[at]!, 0),
      ]);
    const full: number[] = normal(factor.rows, targets);
    normal(factor.solveRows, factor.solveRight).forEach((value: number, at: number): void =>
      assert.ok(Math.abs(value - full[at]!) <= ORTHOGONAL_ROUNDING, `normal entry ${at}`),
    );
  });

  test("compresses an independent design to its column count", (): void => {
    const factor = factorRecoveryMapDesign(design, right, recoveryStereoChart.minimumRatio, recoveryStereoChart.budget);
    assert.deepEqual([factor.rows.length, factor.solveRows.length], [4, 2], "original and compressed row counts");
    // The column norms are √(2² + 2²) and √(4² + 4²).
    assert.ok(Math.abs(factor.scales[0]! - Math.sqrt(8)) <= ORTHOGONAL_ROUNDING, "first column norm");
    assert.ok(Math.abs(factor.scales[1]! - Math.sqrt(32)) <= ORTHOGONAL_ROUNDING, "second column norm");
    assert.ok(Math.abs(factor.designRatio - 1) <= ORTHOGONAL_ROUNDING, "normalized rank");
  });
});
