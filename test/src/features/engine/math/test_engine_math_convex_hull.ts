import { test_engine_math_convex_hull as verify } from "../../../../../packages/engine/src/math/test_engine_math_convex_hull.test";

/**
 * Planar hull construction and point queries on the XZ plane.
 *
 * Scenarios:
 *
 * 1. The square (0,0) (2,0) (2,2) (0,2) with the interior point (1,1) has four
 *    hull vertices; duplicates collapse ((0,0) twice and (1,0) gives two);
 *    three collinear points give two; one point gives one; none gives none; the
 *    equal-x column (0,2) (0,0) with (2,1) gives three.
 * 2. `pointInHull`: (1,1) is inside the square, (3,1) is outside, and a two-vertex
 *    hull encloses nothing.
 * 3. `pointHullDistance`: 0 inside, 1 for (3,1) beside the square, 3 for (3,0)
 *    from a one-vertex hull, 1 for (1,1) from the segment hull (0,0)-(2,0),
 *    Infinity for the empty hull.
 * 4. `nearestHullEdge` of (3,1) on the square has distance 1; of (3,0) on a
 *    one-vertex hull has distance 3 and a collapsed edge; of any point on an
 *    empty hull is refused.
 * 5. `closestPointOnSegmentXZ` on (0,0)-(2,0): (-1,0) clamps to (0,0), (1,1)
 *    projects to (1,0), (3,0) clamps to (2,0); a zero-length segment gives its
 *    own point.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Covers XZ hull degeneracy, containment, distances and edge or segment projections.
 * @evidence contracts/development/testing.md#behavioral-verification Passes planar XYZ fixtures directly to the hull and query functions, including the refused nearest-edge call on an empty hull.
 * @evidence contracts/development/testing.md#independent-expectations The square, duplicates, single point and collinear data have geometric vertex counts. Their axis-aligned edges give literal containment and distances. Segments clamp before or after their endpoints and collapse onto one point.
 */
export function test_engine_math_convex_hull(): void {
  verify();
}
