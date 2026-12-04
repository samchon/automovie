import { test_engine_math_point_hull_distance as verify } from "../../../../../packages/engine/src/math/test_engine_math_point_hull_distance.test";

/**
 * `preparePointHullDistance` gives the distance to a convex hull on the XZ
 * plane, zero inside.
 *
 * Hull: the unit square with corners (0,0), (1,0), (1,1), (0,1) in (x, z).
 *
 * Scenarios:
 *
 * 1. A point inside is 0; a point (2, 0.5) beside an edge is 1; a point (4, 5)
 *    past the corner (1, 1) is 5.
 * 2. An empty hull is Infinity; a one-vertex hull gives the vertex distance.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Covers XZ distance inside a square, beyond its edge and corner, and on empty or single-vertex hulls.
 * @evidence contracts/development/testing.md#behavioral-verification Prepares a reader for the unit square and two readers for the degenerate hulls, then passes only test points to each reader.
 * @evidence contracts/development/testing.md#independent-expectations Inside has zero distance. The perpendicular edge gap is one and the corner displacement (3, 4) has length five. The empty hull gives infinity and a single vertex reduces to point distance.
 */
export function test_engine_math_point_hull_distance(): void {
  verify();
}
