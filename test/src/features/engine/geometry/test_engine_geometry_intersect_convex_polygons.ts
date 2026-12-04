import { test_engine_geometry_intersect_convex_polygons as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_intersect_convex_polygons.test";

/**
 * `intersectConvexPolygons(subject, boundary)` clips a convex subject by a
 * convex boundary (Sutherland-Hodgman), keeping the subject's winding; either
 * may wind either way.
 *
 * Scenarios:
 *
 * 1. [0, 2]^2 clipped by [1, 3]^2, both counter-clockwise: (1,1), (2,1), (2,2),
 *    (1,2).
 * 2. The boundary wound clockwise gives the same four corners; a clockwise subject
 *    gives a clockwise result of area 1.
 * 3. A disjoint boundary and a zero-area (collinear) boundary give [].
 * 4. [0, 1]^2 by [1, 2]^2 touch along x = 1: the zero-area outline [(1, 1)].
 * 5. [0.5, 2]^2 clipped by the unit square, both translated by 1e12 on both axes,
 *    gives the four corners of [0.5, 1]^2 because the boundary's winding is
 *    read from translated area.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names overlap corners and winding, disjoint and collapsed input and zero-area contact.
 * @evidence contracts/development/testing.md#behavioral-verification Clips squares in both subject and boundary orders, then calls the same operation for disjoint, collinear and touching inputs.
 * @evidence contracts/development/testing.md#independent-expectations The coordinate interval overlap [1, 2] by [1, 2] fixes the four overlap corners. Changing the subject order reverses winding. The touching fixture has no positive area.
 */
export function test_engine_geometry_intersect_convex_polygons(): void {
  verify();
}
