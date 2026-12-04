import { test_engine_geometry_mesh_clearance as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_mesh_clearance.test";

/**
 * `measureMeshClearance(front, back, axis)` reads, for each front triangle
 * whose projection overlaps the back, the least signed plane depth difference
 * back - front over the overlap; the extremum may sit at a crossed edge, not a
 * source vertex.
 *
 * Fixtures: front (-2,-1,0), (2,-1,0), (0,2,0) and back (-2,1,1), (0,-2,1),
 * (2,1,1), whose projections cross with every front vertex outside the back;
 * integer-depth unit patches for the spatial cases.
 *
 * Scenarios:
 *
 * 1. The back sloped to depth z = x reaches -4/3 at a crossed edge.
 * 2. Along x, y and z (axes permuted), the front lifted 0, 1 and 2 against the
 *    flat back reads 1 - lift, implicit or reversed indices alike; contact
 *    reads 0; the inputs stay unchanged.
 * 3. An empty front or back, the back moved 10 aside in either direction, and a
 *    triangle parallel to the axis have no reading.
 * 4. Thirteen patches at depths 4..16 spread 4 apart along x, then y: a front
 *    patch at 30 over the i-th reads 20 - i; a front in a gap reads nothing; a
 *    front touching a patch at one vertex reads 20; an enclosing front reads
 *    the deepest, 14, in either back order.
 * 5. Short positions, two indices, index 3 and index -1 refuse ("triangle
 *    buffers"); coordinates 1e308 overflow the projected area, depths +-1e308
 *    the arithmetic, and two 1e308-wide slivers the clipping.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names least signed overlapping depth, crossed-edge extremum, empty projections and numeric refusals.
 * @evidence contracts/development/testing.md#behavioral-verification Measures depth over actual triangle pairs along each axis and over spaced patches, observing empty, contact and error results.
 * @evidence contracts/development/testing.md#independent-expectations The sloped overlap reaches x = −4/3 at its clipped corner. Parallel planes differ by 1 minus lift. The authored slab depths fix every patch result.
 */
export function test_engine_geometry_mesh_clearance(): void {
  verify();
}
