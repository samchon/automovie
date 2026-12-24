import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IRecoveryColumnElimination } from "./IRecoveryColumnElimination";
import { orderRecoveryColumns } from "./orderRecoveryColumns";

describe("orderRecoveryColumns", (): void => {
  /** The nonzeros above the pivots when each row of a grid joins four corners. */
  function grid(size: number): IRecoveryColumnElimination {
    const cliques: number[][] = [];
    for (let i: number = 0; i + 1 < size; i++)
      for (let j: number = 0; j + 1 < size; j++)
        cliques.push([i * size + j, i * size + j + 1, (i + 1) * size + j, (i + 1) * size + j + 1]);
    return orderRecoveryColumns(size * size, cliques);
  }

  test("eliminates a star from its rim without any fill", (): void => {
    const star: IRecoveryColumnElimination = orderRecoveryColumns(5, [[2, 0], [2, 1], [2, 3], [2, 4]]);
    // The last two columns form one pair, so either of them can be the last.
    assert.ok(star.positions[2]! >= 3);
    assert.deepEqual(star.patterns.map((row: Int32Array): number => row.length), [1, 1, 1, 1, 0]);
  });

  test("lists every nonzero of the elimination and each column once", (): void => {
    const { columns, positions, patterns } = grid(9);
    assert.deepEqual([...columns].sort((a, b) => a - b), Array.from({ length: 81 }, (_, i) => i));
    columns.forEach((column: number, at: number): void => assert.equal(positions[column], at));
    // Eliminating a row joins all its columns: the pattern without its first
    // entry must lie in the pattern of that entry.
    for (const pattern of patterns)
      if (pattern.length > 1) {
        const next: Set<number> = new Set(patterns[pattern[0]!]);
        for (const at of pattern.slice(1)) assert.ok(next.has(at));
      }
  });

  test("keeps an ever smaller part of what the row-by-row order of a grid keeps", (): void => {
    // Row by row, a column fills up to its lower right neighbour, which is one column more
    // than the width, and the last row fills its own triangle. That grows with the cube of
    // the width. An order that divides the grid grows with the square of the width times
    // its logarithm, so its part of the row order falls with each doubling.
    let before: number = 1;
    for (const size of [10, 20, 40, 80]) {
      const byRows: number = (size - 1) * (size * (size + 1) - 1) + (size * (size - 1)) / 2;
      const kept: number = grid(size).patterns.reduce((sum: number, row: Int32Array): number => sum + row.length, 0);
      assert.ok(kept / byRows < before, `${kept} of ${byRows} nonzeros at the width ${size}`);
      before = kept / byRows;
    }
  });
});
