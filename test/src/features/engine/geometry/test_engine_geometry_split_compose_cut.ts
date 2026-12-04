import { test_engine_geometry_split_compose_cut as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_split_compose_cut.test";

/**
 * A child's declared `cut` lands its band on the skin's curve in that surface
 * instead of on a station ring.
 *
 * Fixture and closed forms: see `ConstructionSplitCompose` (cylinders of radius
 * 9 mm crossing the end plane z = -30 mm, `f.0` and `f.2` leaning by b = 0.3
 * toward and away from +x about x = +-15 mm, `f.1` straight down, a host
 * ellipse through the four forks x* = 15 cos b / (1 + cos b), y* = +-sqrt(81 -
 * x*^2), 8 columns, 4 rows, composed rails 6 mm with rounding 1 mm).
 *
 * Scenarios:
 *
 * 1. `f.1`'s rail cut by the plane through its facing end frame's point (0, 0,
 *    0.018) with the normal (0.3, 0, 1) in that frame (third axis into the
 *    child), without `compose`, puts `band.f.1`'s end edge on that plane within
 *    1e-7 mm at columns and between them.
 * 2. The station rail of the same tree without the cut stands more than 2 mm off
 *    the plane.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the sloped cut rail, its owning chart and the uncut station contrast.
 * @evidence contracts/development/testing.md#behavioral-verification Realizes the same split tree with and without the declared cut and samples the resulting band edge on and between its columns.
 * @evidence contracts/development/testing.md#independent-expectations The written frame point and normal fix a plane independently of mesh output. Every cut-edge point must lie on its plane while the corresponding station rail misses by more than 2 mm.
 */
export function test_engine_geometry_split_compose_cut(): void {
  verify();
}
