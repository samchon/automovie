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

  test("keeps far less than the row-by-row order of a large grid", (): void => {
    const size: number = 40;
    const kept: number = grid(size).patterns.reduce((sum: number, row: Int32Array): number => sum + row.length, 0);
    // Row by row, each column fills to the width of the grid.
    assert.ok(kept < (size * size * size) / 2, `${kept} nonzeros`);
  });
});
