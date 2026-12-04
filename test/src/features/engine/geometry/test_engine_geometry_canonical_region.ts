import { test_engine_geometry_canonical_region as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_canonical_region.test";

/**
 * `AutoMovieEnginePlanarRegion.triangulate` lays out admitted planar regions
 * canonically: copied points, outer ring counter-clockwise, holes clockwise,
 * outer first; `sourceIndices` maps each point back to the flattened input;
 * `area` is the enclosed area.
 *
 * Scenarios:
 *
 * 1. A counter-clockwise 4 m square with a counter-clockwise unit hole: the outer
 *    is kept, the hole reversed (source indices [0..3, 7, 6, 5, 4]), rings {0,
 *    4} and {4, 4}, area 15; the inputs are unchanged and the points are
 *    copies.
 * 2. A two-point outer ring under label "section" is refused with "section outer
 *    ring needs at least three points".
 * 3. A clockwise square translated by 1e12 m on both axes reverses and
 *    encloses one square metre.
 *
 * @evidence contracts/development/common.md#meaningful-documentation States ring winding, source mapping, ownership, enclosed area and short-ring refusal for planar triangulation.
 * @evidence contracts/development/testing.md#behavioral-verification Triangulates a holed region and a translated clockwise square, reads the canonical points of the holed region and the source indices and area of both, and supplies a short labeled boundary.
 * @evidence contracts/development/testing.md#independent-expectations The input square needs reversal by its signed winding. The outer 4 by 4 square minus the unit hole yields area 15. Translation preserves the signed area and required order.
 */
export function test_engine_geometry_canonical_region(): void {
  verify();
}
