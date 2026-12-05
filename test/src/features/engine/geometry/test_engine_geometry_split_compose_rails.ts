import { test_engine_geometry_split_compose_rails as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_split_compose_rails.test";

/**
 * A composed split's rails are the children's skins cut by the moved planes.
 *
 * Fixture and closed forms: see `ConstructionSplitCompose` (cylinders of radius
 * 9 mm crossing the end plane z = -30 mm, `f.0` and `f.2` leaning by b = 0.3
 * toward and away from +x about x = +-15 mm, `f.1` straight down, a host
 * ellipse through the four forks x* = 15 cos b / (1 + cos b), y* = +-sqrt(81 -
 * x*^2), 8 columns, 4 rows, composed rails 6 mm with rounding 1 mm).
 *
 * Scenarios:
 *
 * 1. At every column and midway between columns, `band.f.1`'s end edge lies on the
 *    cylinder x^2 + y^2 = 81 and on the zero set of the smooth minimum of its
 *    three plane distances, `band.f.0`'s on that of its two, within 1e-7 mm.
 *    The station ring of the tree without `compose` leaves that zero set by
 *    more than 1 mm.
 * 2. Without `round`, `band.f.1`'s end edge lies on the zero set of the plain
 *    minimum of its three plane distances within 1e-7 mm.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names rounded and unrounded plane intersections, between-column samples and an ordinary-station negative control.
 * @evidence contracts/development/testing.md#behavioral-verification Evaluates the realized children's rails through sampled section points and compares the plane-distance minimum with and without rounding.
 * @evidence contracts/development/testing.md#independent-expectations The radius-9 cylinder and its declared planes determine the surface and cutting rules. Removing rounding switches the zero set from the smooth minimum to the plain minimum.
 */
export function test_engine_geometry_split_compose_rails(): void {
  verify();
}
