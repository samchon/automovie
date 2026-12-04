import { test_engine_geometry_split_fan_heading as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_split_fan_heading.test";

/**
 * A fan split's curved seam follows its heading, and correspondence by length
 * starts where the loop and the rail stand closest.
 *
 * Fixture: `ConstructionSplitFan` (a host circle of radius R = 25 sqrt(1 - (30
 * / 80)^2) mm at z = -30, seam 0 the chord x = +8 mm, seam 1 the chord x = -8
 * mm enclosing it, three fingers of radius 7 mm, 32 columns, 4 rows).
 *
 * Scenarios:
 *
 * 1. Every child matched by arclength share realizes with no diagnostic.
 * 2. Seam 0 curved with one knot 4 mm deep at its middle and the heading (0.6, 0,
 *    -0.8) stands in the plane through its chord that holds the heading (normal
 *    (-0.8, 0, -0.6)), its points within 1e-6 mm of it, and leaves the plane x
 *    = 8 mm that the end normal alone would give by more than 1 mm.
 * 3. With child `f.0` hung 4 mm aside (y = 0.004), its band's loop and rail
 *    points, each about its own centroid and read in the rail's plane, turn by
 *    less than 3 degrees on average.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names arclength correspondence, the headed seam plane and the displaced child turning check.
 * @evidence contracts/development/testing.md#behavioral-verification Realizes the fan with headed and displaced configurations, then measures seam positions and the loop-to-rail turn.
 * @evidence contracts/development/testing.md#independent-expectations The prescribed heading and chord determine normal (−0.8,0,−0.6). Points leave the simpler x = 8 plane, and the selected closest arclength match limits average twist.
 */
export function test_engine_geometry_split_fan_heading(): void {
  verify();
}
