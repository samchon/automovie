import assert from "node:assert/strict";
import { test } from "vitest";

import { solveDense } from "./solveDense";

test("several right sides get the numbers that each of them gets alone", (): void => {
  // The second row holds the greatest pivot, so the rows change their places.
  const matrix: Float64Array = Float64Array.of(1, 2, 0.3, 5, -1, 0.7, 0.1, 4, 3);
  const sides: readonly (readonly number[])[] = [[1, 0, 0], [0.2, -3, 7], [0, 0, 0], [1e-9, 1e9, 1 / 3]];
  const together: Float64Array = solveDense(matrix, [0, 1, 2].flatMap((row) => sides.map((side) => side[row]!)), sides.length);
  for (const [side, right] of sides.entries()) {
    const alone: Float64Array = solveDense(matrix, right);
    assert.deepEqual([0, 1, 2].map((row) => together[sides.length * row + side]), [...alone]);
    for (let row: number = 0; row < 3; ++row) {
      const sum: number = alone.reduce((whole, value, column) => whole + matrix[3 * row + column]! * value, 0);
      assert.ok(Math.abs(sum - right[row]!) <= 1e-14 * Math.max(1, ...right.map(Math.abs)), `${sum} for ${right[row]}`);
    }
  }
  assert.deepEqual([...solveDense([4], [1, 2, 3], 3)], [0.25, 0.5, 0.75]);
});
