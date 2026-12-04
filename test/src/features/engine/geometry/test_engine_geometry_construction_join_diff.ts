import { test_engine_geometry_construction_join_diff as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_construction_join_diff.test";

/**
 * A diff join realizes the part cut from the host: the seam lies on both
 * spheres, and no vertex of the host's surface is left inside the cutter.
 *
 * Construction: a sphere of radius 0.015 m centred on the equator of a sphere
 * of radius 0.04 m at distance 0.04 m, cut from it under the angle parameter
 * about the host's outward normal; with R = 0.04, r = 0.015 and d = 0.04, the
 * seam is the circle in the plane x = (R^2 - r^2 + d^2) / 2d.
 *
 * Scenarios:
 *
 * 1. No diagnostic is recorded, and every traced seam point lies on both spheres
 *    within the larger of the two realized spheres' own approximation bounds
 *    (pole spline over the stations plus section spline over 16 points).
 * 2. Every skin vertex the host owns stands outside the cutter within that bound.
 * 3. With one host vertex moved to the cutter's centre the same check reports a
 *    vertex inside, so it is not vacuous.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the difference seam, host-vertex exclusion and a deliberate surface corruption control.
 * @evidence contracts/development/testing.md#behavioral-verification Realizes a spherical subtractive join, observes seam and surviving host positions, then puts one measured host vertex at the cutter centre to exercise the checker.
 * @evidence contracts/development/testing.md#independent-expectations Subtracting the two sphere equations gives their common plane. Surviving host vertices must lie at least one cutter radius from its centre within the spline bound.
 */
export function test_engine_geometry_construction_join_diff(): void {
  verify();
}
