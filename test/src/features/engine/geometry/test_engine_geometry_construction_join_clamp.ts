import { test_engine_geometry_construction_join_clamp as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_construction_join_clamp.test";

/**
 * A clamped join shrinks its chords where they do not fit and keeps them
 * elsewhere, as a bevel's clamped overlap does.
 *
 * Fixture: a post of radius r = 15 mm stands square on a beam of radius R = 15.5
 * mm. Unrolled, the crossing on the post is `h(s) = sqrt(R^2 - r^2 sin^2(s /
 * r))`, whose valley has the radius of curvature `h0 = sqrt(R^2 - r^2)`, 3.9 mm.
 * A rail square to the curve on the valley's inner side folds past that distance,
 * so a 6 mm chord does not fit there and fits on the crests.
 *
 * Scenarios:
 *
 * 1. Without the clamp the join is refused.
 * 2. With it the join stands, its chords in the two valleys under `h0` and on the
 *    two crests 6 mm, and nowhere over.
 * 3. Neighbouring chords differ by a sixth of the largest at most, so the width
 *    runs down smoothly.
 * 4. A 1 mm chord, which fits everywhere, is the same with and without the clamp.
 *
 * @evidence contracts/development/common.md#meaningful-documentation States the unrolled curve, its radius and each expected chord.
 * @evidence contracts/development/testing.md#behavioral-verification Reads the realized rails' distances from the curve.
 * @evidence contracts/development/testing.md#independent-expectations The valley's radius of curvature follows from the two radii alone.
 * @evidence contracts/development/testing.md#distinguishing-cases The unclamped join, the crests and a fitting chord separate a local shrink from none and from a whole one.
 */
export function test_engine_geometry_construction_join_clamp(): void {
  verify();
}
