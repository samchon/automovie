import { test_engine_math_distance_squared as verify } from "../../../../../packages/engine/src/math/test_engine_math_distance_squared.test";

/**
 * The squared segment and prepared point readers return squared Euclidean
 * separation, subject to binary64 range.
 *
 * Scenarios:
 *
 * 1. Skew segments whose lines pass 3 apart read 9, crossing ones 0, and
 *    collinear ones with a gap of 2 read 4.
 * 2. One point against itself reads 0.
 * 3. A point beyond a segment's end reads 25 by the 3-4-5 triangle. A point
 *    2 from its middle reads 4. A repeated query gives the same result.
 * 4. Axis-aligned point pairs cover exact normal and subnormal squares,
 *    squared underflow and squared overflow.
 * 5. A prepared reader keeps the segment values it captured.
 * 6. Compare both squared readers to the squares of their metre counterparts
 *    over 200 seeded sets of endpoints.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Covers bounded and collapsed segments, repeated point reads and squared-distance range.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the public squared segment query and prepared point reader on synthetic coordinates.
 * @evidence contracts/development/testing.md#independent-expectations Perpendicular gaps and endpoint separations give the geometric squares. Dyadic axis gaps square to a power of two, so binary64 determines the range cases. The seeded comparison checks parity with the metre readers.
 */
export function test_engine_math_distance_squared(): void {
  verify();
}
