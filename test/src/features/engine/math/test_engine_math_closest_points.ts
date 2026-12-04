import { test_engine_math_closest_points as verify } from "../../../../../packages/engine/src/math/test_engine_math_closest_points.test";

/**
 * `closestPointsBetweenSegments` gives the witnesses of the separation of two
 * bounded segments.
 *
 * Scenarios:
 *
 * 1. Collinear segments (0..1) and (2..3) on the x axis: the facing endpoints
 *    (1,0,0) and (2,0,0) are the witnesses and the distance is the gap 1.
 * 2. A segment (0,0,0)-(1,0,0) and one (0,0,0)-(0,0,1) sharing an endpoint touch:
 *    distance 0 and both witnesses coincide.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Covers both closest-point witnesses for a separated pair and a touching pair of bounded segments.
 * @evidence contracts/development/testing.md#behavioral-verification Calls closestPointsBetweenSegments on typed XYZ endpoints and checks the reported separation and witnesses.
 * @evidence contracts/development/testing.md#independent-expectations For disjoint collinear segments the facing endpoints are x = 1 and 2. They are one unit apart. The perpendicular pair shares the origin and has zero separation.
 */
export function test_engine_math_closest_points(): void {
  verify();
}
