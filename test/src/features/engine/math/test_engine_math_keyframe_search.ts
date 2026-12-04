import { test_engine_math_keyframe_search as verify } from "../../../../../packages/engine/src/math/test_engine_math_keyframe_search.test";

/**
 * Ordered sample clocks select the first key at or after the sample.
 *
 * Scenarios:
 *
 * 1. Interior queries find their next or exact key, with the first key winning a
 *    tie at a repeated endpoint.
 * 2. A sample before the first key selects it. An empty clock or a sample beyond
 *    the last key returns the clock's size.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Explains which index owns a tied or out-of-range query.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the public engine operation with an empty clock and ordered boundary samples.
 * @evidence contracts/development/testing.md#independent-expectations Reads the earliest qualifying indices directly from the written key order.
 */
export function test_engine_math_keyframe_search(): void {
  verify();
}
