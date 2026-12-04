import { test_engine_geometry_uv_coordinate_source as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_uv_coordinate_source.test";

/**
 * Mesh constructors either emit metric UVs (spans in metres of the surface's
 * own length) or say they emit none.
 *
 * Scenarios:
 *
 * 1. A 3 x 2 polyhedron face, a 3 x 1 region extruded 0.2, a 1 x 1 square lofted 3
 *    m and a radius-3 ring revolved at 8 segments emit one UV pair per vertex.
 * 2. A convex extrusion, a wall and a primitive box emit null UVs.
 * 3. Their spans are 3 (face length), 8 (the region's outer perimeter 3 + 1 + 3 +
 *    1), 3 (loft length) and 6 pi (circumference), none a normalized 1.
 * 4. The region's ring opens its seam at vertex 8 with u = 0 and closes it at
 *    vertex 23 with u = 8.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names metric and absent UV families, unit comparisons and seam endpoints.
 * @evidence contracts/development/testing.md#behavioral-verification Exercises each actual mesh constructor and reads its stored UV pairs, extrema and the extruded ring's seam endpoints.
 * @evidence contracts/development/testing.md#independent-expectations Written lengths fix spans of 3, 8, 3 and circumference 6π. A perimeter seam duplicates the start with accumulated length 8, not a normalized unit.
 */
export function test_engine_geometry_uv_coordinate_source(): void {
  verify();
}
