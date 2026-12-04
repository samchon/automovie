import { test_engine_math_bracketed_bisection as verify } from "../../../../../packages/engine/src/math/test_engine_math_bracketed_bisection.test";

/**
 * `bracketedBisection` finds the boundary of a yes-or-no condition between two
 * arguments.
 *
 * Scenarios:
 *
 * 1. The condition `x < 2` over [0, 5] with tolerance 1e-6 returns a point in [2,
 *    2 + 1e-6], the end where it does not hold.
 * 2. The bracket may run downward: `x > 2` from 5 to 0 returns a point in [2 -
 *    1e-6, 2].
 * 3. A bracket already within the tolerance returns `high`.
 * 4. A zero tolerance is refused.
 * 5. X * x < 2 on [0, 2] to 1e-12 returns the square root of two from above in
 *    exactly 41 readings, none at an end; the mirrored bracket 0 to -2 returns
 *    minus the square root of two; the step x < 0.3 over [0, 1] to 1e-9 returns
 *    a point in [0.3, 0.3 + 1e-9]; a bracket of width 1e-10 with tolerance 1e-9
 *    returns high with no reading.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Covers directed yes-or-no brackets, narrow exits, zero tolerance and the bisection read budget.
 * @evidence contracts/development/testing.md#behavioral-verification Passes predicates and directed endpoints to bracketedBisection. Callback counters distinguish interior sampling from endpoint or already-narrow reads.
 * @evidence contracts/development/testing.md#independent-expectations The analytic thresholds are 2, plus and minus sqrt(2), and 0.3. Halving width 2 until it is at most 1e-12 requires 41 readings. A narrow bracket already has its chosen endpoint.
 */
export function test_engine_math_bracketed_bisection(): void {
  verify();
}
