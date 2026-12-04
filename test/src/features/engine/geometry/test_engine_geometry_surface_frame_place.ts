import { test_engine_geometry_surface_frame_place as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_surface_frame_place.test";

/**
 * `prepareSurfaceFrame` reads a triangle's own frame about its centroid and
 * `placeSurfaceFrame` lays it into a target frame (origin, forward, normal),
 * keeping an explicit outward sign and tiny real samples.
 *
 * Scenarios:
 *
 * 1. The triangle (-1,0,-1), (2,0,-1), (-1,0,2) (centroid the origin) with the
 *    reference normal (0, s, 0), s = +-1, has that normal, and placed on the
 *    level frame facing +x lands at its own points with z multiplied by s.
 * 2. The YZ triangle (0,0,0), (0,3,0), (0,0,3) placed on the level frame lands at
 *    (-1,0,1), (2,0,1), (-1,0,-2), its indices intact.
 * 3. The 1e-180 m triangle (0,0,0), (s,0,0), (0,s,0) (squared area underflows)
 *    placed on a frame of near-parallel directions of length 1e300 keeps its
 *    plane: in units of s it lands at (-1/3, -1/3), x 2/3 and y 2/3, z 0.
 * 4. The triangle of scenario 1 (reference +y) placed at origin (10, 20, 30) with
 *    the skew forward (0, 5, 9) and normal (0, 0, 3) lands at (9, 19, 30), (9,
 *    22, 30), (12, 19, 30): the forward projected into the normal plane, its
 *    edges 3, 3 and sqrt 18 unscaled, its centroid the origin.
 * 5. Placed at its own captured frame it is the source again.
 * 6. Editing the source and a returned point afterwards changes no later
 *    placement.
 * 7. Preparation refuses 0, 1, 2 and 4 points, a repeated point, three collinear
 *    points, an overflowing edge (+-MAX_VALUE) and a zero or in-plane reference
 *    normal; placement refuses a zero forward or normal, a forward along the
 *    normal and a destination that overflows; the prepared triangle still
 *    places at a valid frame afterwards.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names signed normal placement, centroid and length preservation, extreme finite sizes, owned snapshots and both admission boundaries.
 * @evidence contracts/development/testing.md#behavioral-verification Prepares and places actual triangles in level, skewed and extreme frames, then changes sources and supplies malformed geometry or destinations.
 * @evidence contracts/development/testing.md#independent-expectations The written centroids, signed face normals and normalized forward projections fix transformed coordinates. Distances must stay constant. A degenerate basis or unrepresentable destination cannot define that placement.
 */
export function test_engine_geometry_surface_frame_place(): void {
  verify();
}
