import assert from "node:assert/strict";

import { AutoMovieEngineMath } from "@automovie/engine";

/**
 * The prepared KKT factor owns the ordering of its stored coefficient slots.
 *
 * Scenarios:
 * 1. Separately allocated data in the original slot order changes zero and
 *    nonzero coefficients. Multiplication by the KKT matrix gives
 *    (32, 30, 40, 14, 0) for the solution (1, 2, 3, 4, 5).
 * 2. Changes to the dimensions, column starts, row order, edge order or value
 *    count throw RangeError before a numerical factor can be returned.
 * 3. Mutating the preparation input cannot change the accepted slot order.
 * 4. Two cone diagonals reuse the same pattern and keep independent solvers.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Specifies which structures a factor owns and the consequences at binding.
 * @evidence contracts/development/testing.md#behavioral-verification Binds and solves through the public factor operations and checks rejection at the numeric binding call.
 * @evidence contracts/development/testing.md#independent-expectations The KKT matrix times the stated solution gives the right-hand sides for both cone diagonals. A copied slot order is valid and different slot sequences are refused.
 */
export function test_engine_math_quadratic_factor(): void {
  const pattern: Parameters<
    typeof AutoMovieEngineMath.prepareQuadraticFactor
  >[0] = {
    n: 3,
    m: 2,
    equalities: 0,
    columns: Int32Array.of(0, 2, 3, 4),
    rows: Int32Array.of(1, 0, 1, 0),
    values: new Float64Array(4),
    edges: [
      { row: 1, column: 2, value: 1 },
      { row: 0, column: 2, value: 0 },
    ],
    p: Float64Array.of(4, 5, 6),
    q: new Float64Array(3),
    b: new Float64Array(2),
    originalRows: Int32Array.of(0, 1),
    signs: Float64Array.of(1, 1),
    d: Float64Array.of(1, 1, 1),
    e: Float64Array.of(1, 1),
    c: 1,
    normq: 0,
    normb: 0,
  };
  const bind = AutoMovieEngineMath.prepareQuadraticFactor(pattern);
  const numeric: typeof pattern = {
    ...pattern,
    columns: pattern.columns.slice(),
    rows: pattern.rows.slice(),
    values: Float64Array.of(2, 3, 4, 5),
    edges: [
      { row: 1, column: 2, value: 0 },
      { row: 0, column: 2, value: 2 },
    ],
  };
  function checkSolution(): void {
    const solve = bind(numeric).update(Float64Array.of(1, 2));
    const solution = solve?.(Float64Array.of(32, 30, 40, 14, 0));
    assert.ok(solution);
    assert.equal(solution.length, 5);
    assert.ok(solution.every((value, i) => Math.abs(value - (i + 1)) < 1e-10));
  }
  checkSolution();

  const factor = bind(numeric);
  const first = factor.update(Float64Array.of(1, 2));
  const second = factor.update(Float64Array.of(2, 0));
  assert.ok(first);
  assert.ok(second);
  const firstRhs: Float64Array = Float64Array.of(32, 30, 40, 14, 0);
  const secondRhs: Float64Array = Float64Array.of(32, 30, 40, 10, 10);
  const saved: Float64Array | undefined = second(secondRhs);
  assert.ok(saved);
  for (const solution of [first(firstRhs), saved, second(secondRhs)]) {
    assert.ok(solution);
    assert.ok(solution.every((value, i) => Math.abs(value - (i + 1)) < 1e-10));
  }
  saved[0] = 100;
  assert.ok(Math.abs(second(secondRhs)![0]! - 1) < 1e-10);
  assert.equal(first(firstRhs.subarray(1)), undefined);

  const invalid: Partial<typeof pattern>[] = [
    { n: 2, m: 3 },
    { columns: Int32Array.of(0, 1, 3, 4) },
    { rows: Int32Array.of(0, 1, 1, 0) },
    { edges: [...numeric.edges!].reverse() },
    { values: Float64Array.of(2, 3, 4) },
  ];
  for (const changes of invalid)
    assert.throws(() => bind({ ...numeric, ...changes }), RangeError);

  pattern.rows.set([0, 1], 0);
  assert.throws(() => bind(pattern), RangeError);
  checkSolution();
}
