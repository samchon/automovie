import { test_engine_math_segment_small_scale as verify } from "../../../../../packages/engine/src/math/test_engine_math_segment_small_scale.test";

/**
 * The closest-pair helpers keep micrometre-scale geometry: a dimensionless
 * parallel threshold must not replace an interior closest pair.
 *
 * Segments: A from (-5e-6, 0, 0) to (5e-6, 0, 0) and C from (0, -5e-6, 1e-6) to
 * (0, 5e-6, 1e-6), orthogonal ten-micrometre segments one micrometre apart.
 *
 * Scenarios:
 *
 * 1. `closestPointsBetweenSegments` and `segmentSegmentDistance` give the gap
 *    1e-6, with witnesses at the two midpoints (0, 0, 0) and (0, 0, 1e-6).
 * 2. On a 1e-10 metre segment, the prepared point reader gives zero distance
 *    to the midpoint, which is also its own XZ projection.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Covers micrometre closest-point witnesses and projections on a sub-nanometre segment.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the closest-pair, segment distance and XZ projection operations on explicitly scaled XYZ endpoints.
 * @evidence contracts/development/testing.md#independent-expectations The perpendicular midpoint witnesses are one micrometre apart. The smaller test point is the exact midpoint of a 1e-10-metre segment, so distance is zero and projection is unchanged. Fixed tolerances distinguish collapse from rounding.
 */
export function test_engine_math_segment_small_scale(): void {
  verify();
}
