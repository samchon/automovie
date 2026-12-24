import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { createRecoveryColumnRank } from "./createRecoveryColumnRank";
import type { IRecoveryColumnRank } from "./IRecoveryColumnRank";

describe("createRecoveryColumnRank", (): void => {
  /** Sparse rows as [column, value] pairs. */
  function measure(count: number, rows: [number, number][][], tolerance?: number): IRecoveryColumnRank & { rank: number } {
    const squares: Float64Array = new Float64Array(count);
    for (const row of rows) for (const [column, value] of row) squares[column] = squares[column]! + value * value;
    const rounding: number = Number.EPSILON * Math.max(count, rows.length);
    const reader = createRecoveryColumnRank(
      squares.map(Math.sqrt),
      rows.map((row: [number, number][]): number[] => row.map(([column]) => column)),
      rounding,
    );
    for (const row of rows)
      reader.add(row.map(([column]) => column), row.map(([, value]) => value), row.length);
    const found: IRecoveryColumnRank = reader.measure(tolerance ?? rounding);
    return { ...found, rank: count - found.weak.length };
  }

  test("gives perpendicular columns of any length the ratio one", (): void => {
    const found: ReturnType<typeof measure> = measure(3, [[[0, 1e-9]], [[1, 5]], [[2, 1e12]]]);
    assert.equal(found.rank, 3);
    assert.ok(Math.abs(found.ratio - 1) <= 1e-12);
    assert.deepEqual(found.unresolved, []);
  });

  test("measures the ratio of two nearly parallel columns", (): void => {
    // Unit columns at the angle a have the singular values sqrt(1 +- cos a).
    const a: number = 1e-6;
    const found: ReturnType<typeof measure> = measure(2, [[[0, 1], [1, Math.cos(a)]], [[1, Math.sin(a)]]]);
    assert.equal(found.rank, 2);
    assert.ok(Math.abs(found.ratio / (a / 2) - 1) <= 0.02, `${found.ratio}`);
  });

  test("counts every direction below the tolerance and names only its columns", (): void => {
    // Two pairs of nearly parallel columns and one column of its own.
    const a: number = 1e-6;
    const pair = (at: number, angle: number): [number, number][][] => [
      [[at, 1], [at + 1, Math.cos(angle)]],
      [[at + 1, Math.sin(angle)]],
    ];
    const rows: [number, number][][] = [...pair(0, a), ...pair(2, 2 * a), [[4, 1]]];
    assert.equal(measure(5, rows).rank, 5);
    const found = measure(5, rows, 1e-5);
    assert.equal(found.rank, 3);
    assert.deepEqual(found.unresolved, [0, 1, 2, 3]);
    assert.ok(Math.abs(found.weak[0]! / (a / 2) - 1) <= 0.02, `${found.weak[0]}`);
    assert.ok(Math.abs(found.weak[1]! / a - 1) <= 0.02, `${found.weak[1]}`);
  });

  test("names a chain of differences and an unobserved column, but no resolved one", (): void => {
    // Differences leave the common height of 0, 1 and 2 free. Column 3 is never
    // seen and column 4 is held.
    const found: ReturnType<typeof measure> = measure(5, [[[0, -1], [1, 1]], [[1, -1], [2, 1]], [[4, 2]]]);
    assert.equal(found.rank, 3);
    assert.equal(found.ratio, 0);
    assert.deepEqual(found.unresolved, [0, 1, 2, 3]);
  });

  test("resolves the chain at any length once one end is held", (): void => {
    const count: number = 3000;
    const rows: [number, number][][] = [[[0, 1]]];
    for (let i: number = 1; i < count; i++) rows.push([[i - 1, -1], [i, 1]]);
    assert.equal(measure(count, rows).rank, count);
    assert.equal(measure(count, rows.slice(1)).rank, count - 1);
    assert.equal(measure(count, rows.slice(1)).unresolved.length, count);
  });

  test("finds the unresolved direction of a triangle with a large diagonal", (): void => {
    // Kahan's triangle: every entry of its diagonal is large while the smallest
    // singular value falls below the rounding of the rows.
    const size: number = 90,
      sine: number = Math.sin(1.2),
      cosine: number = Math.cos(1.2);
    const rows: [number, number][][] = Array.from({ length: size }, (_: unknown, i: number): [number, number][] =>
      Array.from({ length: size - i }, (_: unknown, k: number): [number, number] => [i + k, sine ** i * (k === 0 ? 1 : -cosine)]),
    );
    const found: ReturnType<typeof measure> = measure(size, rows);
    assert.ok(found.rank < size, `ratio ${found.ratio}`);
    assert.ok(found.unresolved.length > 0);
  });
});
