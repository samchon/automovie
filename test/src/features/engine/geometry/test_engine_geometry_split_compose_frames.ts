import { test_engine_geometry_split_compose_frames as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_split_compose_frames.test";

/**
 * A composed split is a function of the children's frames, and its profile
 * carries the ribbons only.
 *
 * Fixture and closed forms: see `ConstructionSplitCompose` (cylinders of radius
 * 9 mm crossing the end plane z = -30 mm, `f.0` and `f.2` leaning by b = 0.3
 * toward and away from +x about x = +-15 mm, `f.1` straight down, a host
 * ellipse through the four forks x* = 15 cos b / (1 + cos b), y* = +-sqrt(81 -
 * x*^2), 8 columns, 4 rows, composed rails 6 mm with rounding 1 mm).
 *
 * Scenarios:
 *
 * 1. With b = 0.45 and the plane written in the tree's frame the forks stand at
 *    the new x* within 1e-6 mm.
 * 2. A profile with no knots under `compose` is admitted; one with a knot, and one
 *    with a heading, are refused naming the conflict.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names frame-dependent relocation and admissible empty profile versus conflicting controls.
 * @evidence contracts/development/testing.md#behavioral-verification Realizes the changed lean and plane, then submits empty, knotted and headed profiles to the same composed split.
 * @evidence contracts/development/testing.md#independent-expectations Using b = 0.45 in the crossing formula fixes the moved fork. Authored knots and heading conflict with planes determined from the child frames.
 */
export function test_engine_geometry_split_compose_frames(): void {
  verify();
}
