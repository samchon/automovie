import { test_engine_kinematics_resolve_center_of_mass_margin as verify } from "../../../../../packages/engine/src/kinematics/test_engine_kinematics_resolve_center_of_mass_margin.test";

/**
 * `AutoMovieEngineKinematics.resolveAutoMovieCenterOfMassMargin` is Hof's margin of stability: the
 * horizontal distance from a point to the nearest edge of the support's convex
 * hull on the floor plane (x, z), positive inside and negative outside (Hof,
 * Gazendam and Sinke 2005).
 *
 * The support is the unit square [0, 1] x [0, 1] in x and z, given out of order
 * with an interior point and heights, so a margin read without the hull or with
 * the height fails.
 *
 * Scenarios:
 *
 * 1. The square's centre at any height is 0.5 m inside.
 * 2. A point a quarter metre beyond the far edge is -0.25 m.
 * 3. A point on an edge is 0.
 * 4. Two support points are a segment, no area: a point on it is no margin and a
 *    point beside it is outside by its distance.
 * 5. No support point is refused.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Covers signed support margins in XZ, zero on the boundary, degenerate support and empty-input refusal.
 * @evidence contracts/development/testing.md#behavioral-verification Calls resolveAutoMovieCenterOfMassMargin on an unordered square with extra heights and an interior support point, then on a segment and an empty support.
 * @evidence contracts/development/testing.md#independent-expectations The square centre is half a metre from its nearest edge. One point is a quarter metre outside and an exact edge point has zero margin. A segment has no interior area.
 */
export function test_engine_kinematics_resolve_center_of_mass_margin(): void {
  verify();
}
