import { test_engine_geometry_planar_segments_meet as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_planar_segments_meet.test";

/**
 * `planarSegmentsMeet(a0, a1, b0, b1)` says whether two closed segments share a
 * point, touching included, within the absolute 1e-12 tolerance.
 *
 * Scenarios:
 *
 * 1. The diagonals of the square [0, 2]^2 cross: true.
 * 2. A T (a stem ending on the bar), a shared endpoint and overlapping collinear
 *    segments meet; a stem ending 1e-6 short of the bar does not.
 * 3. Parallel, and collinear but disjoint, segments do not meet.
 * 4. A zero-length segment at (0.5, 0) meets the segment through it; one at (5,
 *    0), on that segment's line beyond its end, does not.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names proper crossing, closed endpoint and collinear contact, disjoint edges and point segments.
 * @evidence contracts/development/testing.md#behavioral-verification Queries the public segment predicate on explicit crossing and non-crossing coordinates, including a stem one micrometre short.
 * @evidence contracts/development/testing.md#independent-expectations The diagonals intersect and endpoint-inclusive intervals meet on the written touches. The short stem's gap exceeds the declared tolerance. A point outside the closed interval cannot meet.
 */
export function test_engine_geometry_planar_segments_meet(): void {
  verify();
}
