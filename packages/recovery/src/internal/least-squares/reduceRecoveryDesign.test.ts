import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { reduceRecoveryDesign } from "./reduceRecoveryDesign";

describe("reduceRecoveryDesign", (): void => {
  // The lengths of the columns and their product with the right side decide the
  // minimizer, so they must survive.
  test("keeps the normal equations of square and of tall designs", (): void => {
    for (const count of [3, 4, 50]) {
      const rows: number[][] = Array.from({ length: count }, (_: unknown, at: number): number[] => [1, at, at * at - 2]);
      const right: number[] = rows.map((_: number[], at: number): number => Math.cos(at));
      const reduced: ReturnType<typeof reduceRecoveryDesign> = reduceRecoveryDesign(rows, right);
      assert.equal(reduced.rows.length, 3);
      for (let i: number = 0; i < 3; i++) {
        for (let j: number = 0; j < 3; j++) close(product(rows, i, j), product(reduced.rows, i, j));
        close(
          rows.reduce((sum: number, row: number[], at: number): number => sum + row[i]! * right[at]!, 0),
          reduced.rows.reduce((sum: number, row: number[], at: number): number => sum + row[i]! * reduced.right[at]!, 0),
        );
      }
    }
  });

  test("refuses fewer rows than columns", (): void => {
    assert.throws(() => reduceRecoveryDesign([[1, 2]], [1]));
  });
});

function product(rows: readonly (readonly number[])[], i: number, j: number): number {
  return rows.reduce((sum: number, row: readonly number[]): number => sum + row[i]! * row[j]!, 0);
}

function close(expected: number, actual: number): void {
  assert.ok(Math.abs(expected - actual) <= 1e-9 * Math.max(1, Math.abs(expected)), `${expected} ${actual}`);
}
