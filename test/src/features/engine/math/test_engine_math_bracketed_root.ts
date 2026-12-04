import { test_engine_math_bracketed_root as verify } from "../../../../../packages/engine/src/math/test_engine_math_bracketed_root.test";

/**
 * `bracketedRoot` returns the argument where a continuous function crosses zero
 * inside its bracket.
 *
 * Scenarios:
 *
 * 1. X^2 - 2 on [0, 2], given in either order, returns the square root of two
 *    within 1e-11 at tolerance 1e-12.
 * 2. Cos x - x on [0, 1] returns the fixed point 0.7390851332151607 within 1e-12.
 * 3. A function that is zero at an end returns that end: x - 3 on [3, 5] and on
 *    [1, 3] both return exactly 3 after four reads in all.
 * 4. X^3 - 2x - 5 on [2, 3] to 1e-12 returns 2.0945514815423265 within 1e-11 in
 *    fewer than 20 evaluations (bisection needs about 40).
 * 5. The steep and flat exp(8x) - 2 on [-1, 1] returns ln 2 / 8 within 1e-11.
 * 6. Ends of one sign, and a zero tolerance, are refused.
 * 7. `bracketedRootSearch` takes the same steps for a function that always reads,
 *    giving `bracketedRoot`'s result as a success. A function with no reading
 *    at the end 0 refuses with `evaluation` at 0. One with no reading inside
 *    stops at its first chord point, 1 for x^2 - 2 on [0, 2], after reading
 *    only 0, 2 and 1.
 * 8. One step leaves a bracket of [1, 2] for x^2 - 2 in either order.
 *    The total-function entry throws when that width exceeds the tolerance.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Covers reversible brackets, endpoint roots, nonlinear convergence, and invalid root conditions.
 * @evidence contracts/development/testing.md#behavioral-verification Passes continuous scalar functions directly to bracketedRoot and records calls at endpoint and cubic cases. The two invalid inputs are exercised at the same entry.
 * @evidence contracts/development/testing.md#independent-expectations The square, linear and exponential roots come from sqrt(2), 3, and ln(2)/8. The cosine and cubic have fixed numerical references. Endpoint equality and the cubic read budget distinguish failed convergence and redundant sampling.
 */
export function test_engine_math_bracketed_root(): void {
  verify();
}
