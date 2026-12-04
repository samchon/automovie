import { test_engine_physics_physical_planar_polygon as verify } from "../../../../../packages/engine/src/physics/test_engine_physics_physical_planar_polygon.test";

/**
 * The planar polygon helpers keep Euclid's `ConvexPolygon2D` semantics the
 * ported balance modules rely on: clockwise vertices, the empty polygon's area
 * not a number, the area centroid, the line-of-sight order, a boundary point
 * inside, IHMC's shrink and inequality rows, and a frame whose y is left of
 * forward.
 *
 * Scenarios:
 *
 * 1. The hull of a 2 x 1 rectangle's corners, shuffled with a duplicate and an
 *    edge midpoint, is its four corners, clockwise (negative shoelace).
 * 2. Areas: the rectangle 2, a trapezoid 3, a point 0, nothing 0; the trapezoid's
 *    centroid is its area centroid, not its vertices' mean.
 * 3. From (3, 0) the unit square's visible vertices are (1, -1) then (1, 1).
 * 4. A boundary point is inside; signed distances -1 at the square's centre and 2
 *    at (3, 0); (3, 0) projects to (1, 0), the centre to itself.
 * 5. Two unit squares overlapping by a quarter intersect in area 0.25; disjoint
 *    ones in nothing.
 * 6. Shrinking the 2 x 2 square by 0.5 leaves area 1, by 1.5 its centroid; a 1 m
 *    segment by 0.2 keeps its middle 0.6 m.
 * 7. The square's rows hold its centre and exclude (3, 0); a point's rows hold
 *    only it.
 * 8. A frame facing world +z has its left along world +x, and maps back.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Identifies polygon orientation, centroid, containment, projection, intersection, safe shrink and world/local frame behavior.
 * @evidence contracts/development/testing.md#behavioral-verification Exercises typed rectangle, trapezoid, point and empty sets, including duplicate vertices and contact on a boundary.
 * @evidence contracts/development/testing.md#independent-expectations Shoelace sign and areas, analytic centroid and hand-measured distances distinguish the operations. The square's distances are -1 at center and 2 outside, and its shrunk area is 1.
 */
export function test_engine_physics_physical_planar_polygon(): void {
  verify();
}
