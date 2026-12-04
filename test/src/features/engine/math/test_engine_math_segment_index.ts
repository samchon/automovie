import { test_engine_math_segment_index as verify } from "../../../../../packages/engine/src/math/test_engine_math_segment_index.test";

/**
 * Binary segment lookup retains the ending-segment tie at an interior key.
 *
 * Scenarios:
 *
 * 1. Length-2, length-3, irregular and 200-key increasing arrays agree with a
 *    direct inclusive linear scan at every midpoint, interior key and two
 *    off-grid times.
 * 2. A two-key sequence returns zero, exact interior keys choose their preceding
 *    segment, and strict-interior first/last midpoints select their straddling
 *    segment.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Covers ordered segment lookup, including exact interior keys and strict interior midpoints.
 * @evidence contracts/development/testing.md#behavioral-verification Calls segmentIndex on two-key, short, irregular and 200-key arrays at exact keys, midpoints and off-grid times.
 * @evidence contracts/development/testing.md#independent-expectations An inclusive linear scan is independent of the binary search. The explicit assertions pin the preceding segment at a tie and the straddling segment at a midpoint.
 */
export function test_engine_math_segment_index(): void {
  verify();
}
