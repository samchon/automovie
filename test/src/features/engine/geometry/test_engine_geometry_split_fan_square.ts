import { test_engine_geometry_split_fan_square as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_split_fan_square.test";

/**
 * A profile's `square` makes the outer bands leave the host's ring square to
 * it.
 *
 * Fixture: `ConstructionSplitFan` (a host circle of radius R = 25 sqrt(1 - (30
 * / 80)^2) mm at z = -30, seam 0 the chord x = +8 mm, seam 1 the chord x = -8
 * mm enclosing it, three fingers of radius 7 mm, 32 columns, 4 rows).
 *
 * Host here: an elliptic section of half extents r and 0.6 r shrinking along
 * its path, whose station lines lean along its ring.
 *
 * Scenarios:
 *
 * 1. Without `square`, the outer bands' arc columns 3 to 21 (at least 0.59 rad of
 *    clock from either fork, outside the corner turn's 0.3) leave the loop
 *    leaning along it: the cosine of a column's start direction with the host
 *    ring's tangent exceeds 0.02 somewhere (0.046).
 * 2. With `square`, every such column leaves square to the ring (cosine at most
 *    1e-6).
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the shrinking ellipse, protected arc range and leaning versus orthogonal departure.
 * @evidence contracts/development/testing.md#behavioral-verification Realizes both square settings and computes dot products between band start direction and host ring tangent on the same arc columns.
 * @evidence contracts/development/testing.md#independent-expectations An orthogonal departure has zero tangent projection outside the corner turn. The leaning baseline supplies a nonzero measured control.
 */
export function test_engine_geometry_split_fan_square(): void {
  verify();
}
