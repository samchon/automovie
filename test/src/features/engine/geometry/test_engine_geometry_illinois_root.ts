import { test_engine_geometry_illinois_root as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_illinois_root.test";

/**
 * `AutoMovieEngineIllinois.root(f, a, b, tolerance, iterations)` finds a root
 * inside a sign-changing bracket by regula falsi with the Illinois halving
 * (Dowell and Jarratt 1971).
 *
 * Scenarios:
 *
 * 1. The function x^2 - 2 on [0, 2] and on [2, 0] gives sqrt 2 within 1e-12.
 * 2. The function exp(x) - 2 on [0, 5], where plain regula falsi keeps one end for
 *    hundreds of steps, reaches ln 2 with |f| <= 1e-12 within 20 steps (13
 *    suffice).
 * 3. An end at a root is returned as it is; ends of one sign give null; zero steps
 *    return the first end.
 * 4. `search` takes the same steps for a function that always reads, giving
 *    `root`'s result as a success. A function with no reading at the end 2
 *    refuses with `evaluation` at 2. One with no reading inside stops at its
 *    first chord point, 1 for x^2 - 2 on [0, 2] (chord from -2 to 2), after
 *    reading only 0, 2 and 1. Same-sign ends refuse with `bracket`.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names bracket order, stagnation control, budget and endpoint decisions.
 * @evidence contracts/development/testing.md#behavioral-verification Finds roots of the actual quadratic and exponential functions with the public solver and observes its bracket and exhausted-step limits.
 * @evidence contracts/development/testing.md#independent-expectations The written functions have roots √2 and ln(2). Endpoint roots and same-sign bounds are identified directly from their function values.
 */
export function test_engine_geometry_illinois_root(): void {
  verify();
}
