import { test_engine_geometry_split_fan_reach as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_split_fan_reach.test";

/**
 * A profile's `reach` shortens the ribbons at each fork and so the folds the
 * curved seam makes.
 *
 * Fixture: `ConstructionSplitFan` (a host circle of radius R = 25 sqrt(1 - (30
 * / 80)^2) mm at z = -30, seam 0 the chord x = +8 mm, seam 1 the chord x = -8
 * mm enclosing it, three fingers of radius 7 mm, 32 columns, 4 rows).
 *
 * Scenarios:
 *
 * 1. The headed tree of the heading test on 96 columns, read every 1/384 turn and
 *    1/40 of each band's span where a normal flips from its neighbour's, has
 *    folds at the whole ribbon length; with the ribbons kept at a quarter at
 *    each fork there are fewer than a quarter as many.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the common sampling population and reduction in normal flips at shortened forks.
 * @evidence contracts/development/testing.md#behavioral-verification Realizes the same headed fan at full and quarter reach and samples neighbouring surface normals on a fixed dense grid.
 * @evidence contracts/development/testing.md#independent-expectations Keeping the angular and station sampling unchanged isolates the reach change. The quarter-of-baseline threshold distinguishes actual fold relief from an unchanged surface.
 */
export function test_engine_geometry_split_fan_reach(): void {
  verify();
}
