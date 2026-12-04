import { test_engine_geometry_split_compose_shared_seam as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_split_compose_shared_seam.test";

/**
 * One seam of a composed split is shared by its two bands at every clock.
 *
 * Fixture and closed forms: see `ConstructionSplitCompose` (cylinders of radius
 * 9 mm crossing the end plane z = -30 mm, `f.0` and `f.2` leaning by b = 0.3
 * toward and away from +x about x = +-15 mm, `f.1` straight down, a host
 * ellipse through the four forks x* = 15 cos b / (1 + cos b), y* = +-sqrt(81 -
 * x*^2), 8 columns, 4 rows, composed rails 6 mm with rounding 1 mm).
 *
 * Scenarios:
 *
 * 1. At the eight mid-column shares of seam 0, `band.f.0`'s and `band.f.1`'s loop
 *    points agree within 1e-9 mm and their clock derivatives are opposite
 *    within 1e-9 of their length.
 * 2. An authored curved seam without `compose` (one knot 6 mm deep, 12 mm along
 *    the chord, on the roomier host) leaves the two bands' own interpolations
 *    apart by more than 1e-7 mm there.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names shared positions, reversed derivatives and comparison with independently interpolated authored seams.
 * @evidence contracts/development/testing.md#behavioral-verification Samples both neighbouring composed bands at mid-column clocks, then repeats for an ordinary authored curved seam.
 * @evidence contracts/development/testing.md#independent-expectations A single shared seam traces identical points from both bands and reverses the derivative under opposite traversal. The non-composed fixture supplies a distinct independent interpolation.
 */
export function test_engine_geometry_split_compose_shared_seam(): void {
  verify();
}
