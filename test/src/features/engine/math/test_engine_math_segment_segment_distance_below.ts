import { test_engine_math_segment_segment_distance_below as verify } from "../../../../../packages/engine/src/math/test_engine_math_segment_segment_distance_below.test";

/**
 * The prepared rejection predicate preserves the strict metre boundary.
 *
 * Scenarios:
 * 1. Parallel axes before, at, and after the limit agree with the metre norm.
 * 2. Combined coordinate offsets and subnormal or overflowing squares keep
 *    the original comparison.
 * 3. Nonpositive and unlimited radii preserve the strict comparison.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the strict comparison, adjacent distance boundaries, and extreme radius cases.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the prepared predicate directly on typed parallel and coincident segment endpoints.
 * @evidence contracts/development/testing.md#independent-expectations The separate public metre distance supplies the strict comparison at each offset, and coincident segments have zero distance.
 */
export function test_engine_math_segment_segment_distance_below(): void {
  verify();
}
