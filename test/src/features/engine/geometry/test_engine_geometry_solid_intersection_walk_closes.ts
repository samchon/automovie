import { test_engine_geometry_solid_intersection_walk_closes as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_solid_intersection_walk_closes.test";

/**
 * A walked loop closes the first time it comes round, wherever the walk's last
 * step would land.
 *
 * Fixture: a cylinder of radius 10 mm leaning by an angle from a plane's normal
 * crosses the plane in an ellipse of half axes 10 and 10 over the cosine of the
 * angle, whose perimeter Ramanujan's second formula gives. The leans run from 0
 * to 60 degrees by a quarter degree, so the stretch left before the start takes
 * every share of a step, just over one among them.
 *
 * Scenarios:
 *
 * 1. Every trace is closed and its 12 points' chords sum to the perimeter within
 *    20 %; a loop walked twice would sum to twice that.
 *
 * @evidence contracts/development/common.md#meaningful-documentation States the fixture, its closed form and why the leans are swept.
 * @evidence contracts/development/testing.md#behavioral-verification Reads the traced points the public intersection returns.
 * @evidence contracts/development/testing.md#independent-expectations The perimeter is an ellipse's, from the radius and the lean alone.
 * @evidence contracts/development/testing.md#distinguishing-cases A walk that misses its start goes round again and doubles the length.
 */
export function test_engine_geometry_solid_intersection_walk_closes(): void {
  verify();
}
