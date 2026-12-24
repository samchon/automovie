import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieSingularDecomposition } from "@automovie/interface";

import { decomposeRecoveryMatrix } from "./decomposeRecoveryMatrix";

describe("decomposeRecoveryMatrix", (): void => {
  test("finds the singular values of a scaled rotation at every size of its entries", (): void => {
    // Rows (3, 4) and (-4, 3) are orthogonal, so both singular values are 5.
    for (const scale of [1e-100, 1, 1e100]) {
      const { singularValues }: IAutoMovieSingularDecomposition =
        decomposeRecoveryMatrix([[3 * scale, 4 * scale], [-4 * scale, 3 * scale]], 30);
      assert.ok(singularValues.every((value: number): boolean => Math.abs(value / (5 * scale) - 1) <= 1e-14), singularValues.join());
    }
  });

  test("leaves columns orthogonal to the rounding of their own length", (): void => {
    for (const count of [6, 60, 600]) {
      const rows: number[][] = Array.from({ length: count }, (_: unknown, i: number): number[] =>
        Array.from({ length: 5 }, (_: unknown, k: number): number => ((i + 1) / count) ** k),
      );
      const { leftColumns, singularValues }: IAutoMovieSingularDecomposition = decomposeRecoveryMatrix(rows, 30);
      let largest: number = 0;
      for (let a: number = 0; a < 5; a++)
        for (let b: number = 0; b < a; b++)
          largest = Math.max(largest, Math.abs(leftColumns[a]!.reduce((sum: number, value: number, i: number): number => sum + value * leftColumns[b]![i]!, 0)));
      assert.ok(largest <= 2 * Math.max(64, count) * Number.EPSILON, `${count} rows: ${largest}`);
      // The squares of the singular values add up to those of the entries.
      const squares: number = rows.flat().reduce((sum: number, value: number): number => sum + value * value, 0);
      assert.ok(Math.abs(singularValues.reduce((sum: number, value: number): number => sum + value * value, 0) / squares - 1) <= 1e-13);
    }
  });

  test("refuses a solve that its sweeps do not finish", (): void => {
    assert.throws(() => decomposeRecoveryMatrix([[1, 1], [0, 1]], 1), /sweep budget exhausted/u);
  });
});
