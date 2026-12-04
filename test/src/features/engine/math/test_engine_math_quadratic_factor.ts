import { test_engine_math_quadratic_factor as verify } from "../../../../../packages/engine/src/math/test_engine_math_quadratic_factor.test";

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
 * 5. An intervening measurement leaves both previously returned residual vectors intact.
 * 6. A nested interior solve on the same factor handles a different bound
 *    while the caller is solving a Newton direction. The outer interval
 *    remains active at x = 1, and the nested minimizer is x = 2.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Specifies which structures a factor owns and the consequences at binding.
 * @evidence contracts/development/testing.md#behavioral-verification Binds and solves through the public factor operations and checks rejection at the numeric binding call.
 * @evidence contracts/development/testing.md#independent-expectations The KKT matrix times the stated solution gives the right-hand sides for both cone diagonals. A copied slot order is valid and different slot sequences are refused.
 */
export function test_engine_math_quadratic_factor(): void {
  verify();
}
