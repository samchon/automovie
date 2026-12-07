import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { preparePresolveHumanSeidel } from "./preparePresolveHumanSeidel";

describe("preparePresolveHumanSeidel", () => {
  test("normalizes rows from first onward, folds 1-variable rows into bounds, and drops looser parallel rows", () => {
    const presolve = preparePresolveHumanSeidel(1);
    const inputRows: readonly (readonly [number, number, number])[] = [
      // Row 0 is before `first` and must stay untouched.
      [3, 4, -5],
      // Row 1: 2 x0 - 6 <= 0 => x0 <= 3 (tightens high[0] from 10 to 3).
      [2, 0, -6],
      // Row 2: -4 x1 + 4 <= 0 => x1 >= 1 (tightens low[1] from -5 to 1).
      [0, -4, 4],
      // Row 3: 3 x0 + 4 x1 - 15 <= 0 => unit [0.6, 0.8, -3] (looser).
      [3, 4, -15],
      // Row 4: 6 x0 + 8 x1 - 20 <= 0 => unit [0.6, 0.8, -2] (tighter parallel row, kept).
      [6, 8, -20],
    ];
    const lower: readonly [number, number] = [-5, -5];
    const upper: readonly [number, number] = [10, 10];

    const out = presolve(inputRows, lower, upper);
    assert.equal(out.feasible, true);
    // Input arrays remain unmutated.
    assert.deepEqual(inputRows[3], [3, 4, -15]);
    assert.deepEqual(lower, [-5, -5]);
    assert.deepEqual(upper, [10, 10]);

    // Row 0 preserved verbatim.
    assert.deepEqual(out.rows[0], [3, 4, -5]);
    // 1-variable rows folded into bounds and replaced with trivial [0, 0, -1].
    assert.ok(Math.abs(out.high[0] - 3) < 1e-12);
    assert.ok(Math.abs(out.low[1] - 1) < 1e-12);
    assert.deepEqual(out.rows[1], [0, 0, -1]);
    assert.deepEqual(out.rows[2], [0, 0, -1]);
    // Parallel pair: row 3 (c=-3, looser) dropped; row 4 (c=-2, tighter) normalized and kept.
    assert.deepEqual(out.rows[3], [0, 0, -1]);
    assert.ok(Math.abs(out.rows[4]![0] - 0.6) < 1e-12);
    assert.ok(Math.abs(out.rows[4]![1] - 0.8) < 1e-12);
    assert.ok(Math.abs(out.rows[4]![2] + 2) < 1e-12);
  });

  test("marks a zero-coefficient row infeasible only when its constant exceeds the tolerance", () => {
    const presolve = preparePresolveHumanSeidel(0);
    const trivial = presolve([[0, 0, -0.5]], [-1, -1], [1, 1]);
    assert.equal(trivial.feasible, true);
    assert.deepEqual(trivial.rows[0], [0, 0, -1]);

    const violated = presolve([[0, 0, 1e-6]], [-1, -1], [1, 1]);
    assert.equal(violated.feasible, false);
  });
});
