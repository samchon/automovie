import { test_engine_geometry_split_compose_forks as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_split_compose_forks.test";

/**
 * A split whose end is composed of its children takes its forks and its seams'
 * planes and valleys from the children's own skins.
 *
 * Fixture and closed forms: see `ConstructionSplitCompose` (cylinders of radius
 * 9 mm crossing the end plane z = -30 mm, `f.0` and `f.2` leaning by b = 0.3
 * toward and away from +x about x = +-15 mm, `f.1` straight down, a host
 * ellipse through the four forks x* = 15 cos b / (1 + cos b), y* = +-sqrt(81 -
 * x*^2), 8 columns, 4 rows, composed rails 6 mm with rounding 1 mm).
 *
 * Scenarios:
 *
 * 1. Composed, no diagnostic; the faces are the host, the three children and the
 *    three bands.
 * 2. `band.f.0`'s two forks stand at x = x*, z = -30 and `band.f.2`'s at x = -x*,
 *    within 1e-6 mm, although the authored phases put them elsewhere. Without
 *    `compose`, `band.f.0`'s first fork stands more than 0.3 mm off x*.
 * 3. The seam columns lie in the bisector planes within 1e-6 mm, leave along the
 *    planes' normals (+-cos(b / 2), 0, sin(b / 2)) within 1e-9, stand within
 *    0.3 mm of `f.1`'s cylinder and reach more than 0.9 of the valley's depth
 *    (9 - x*) / tan(b / 2). Without `compose` the seam is the chord in the end
 *    plane: depth 0, more than 1 mm inside the cylinder, ruled more than 0.1
 *    off the normal.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names computed forks, bisector planes and cylinder valleys with an authored-phase control.
 * @evidence contracts/development/testing.md#behavioral-verification Realizes composed and ordinary versions of the three-child split, then measures fork positions, seam directions and depth.
 * @evidence contracts/development/testing.md#independent-expectations Intersecting the two radius-9 cylinders yields the stated x* and y coordinates. Half the lean sets the bisector normal, and the child's radius sets valley reach.
 */
export function test_engine_geometry_split_compose_forks(): void {
  verify();
}
