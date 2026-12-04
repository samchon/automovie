import { test_engine_math_point_segment_distance as verify } from "../../../../../packages/engine/src/math/test_engine_math_point_segment_distance.test";

/**
 * The prepared point reader measures distance to a closed segment.
 *
 * Scenarios:
 *
 * 1. A point above the middle of a segment on the x axis is 1 away.
 * 2. A point past an endpoint measures to that endpoint: (3, 0, 0) is 2 from the
 *    segment (-1..1).
 * 3. Coincident endpoints give the point distance: (0, 3, 4) is 5.
 * 4. A point (3, 4, 0) is 5 from the same collapsed segment.
 * 5. Editing the endpoint records after preparation leaves the reader's
 *    segment fixed.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Covers perpendicular interior projection, clamping to an endpoint and coincident endpoints.
 * @evidence contracts/development/testing.md#behavioral-verification Prepares the public distance reader on typed endpoints and reuses it on different points and after the caller edits the endpoints.
 * @evidence contracts/development/testing.md#independent-expectations The axial fixtures give a perpendicular distance of one and an endpoint gap of two. Both collapsed fixtures reduce to a 3-4-5 point distance.
 */
export function test_engine_math_point_segment_distance(): void {
  verify();
}
