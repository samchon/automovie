import { test_engine_geometry_mesh_path as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_mesh_path.test";

/**
 * `AutoMovieEngineMeshPath` cuts a mesh on a path plane and reads the loop
 * that holds the path point; `newell` and `centroid` read a closed polygon.
 *
 * Scenarios:
 *
 * 1. `newell` of the counter-clockwise square (0,0,0), (2,0,0), (2,2,0), (0,2,0)
 *    is (0,0,8), twice its area 4 along +z; reversed it is (0,0,-8); of the
 *    triangle (0,0,0), (3,0,0), (0,3,0) it is (0,0,9).
 * 2. `centroid` of the square is (1,1,0) and of the triangle (1,1,0), in either
 *    winding; fewer than three points and three collinear points have none.
 * 3. `cut` of the cube [-5, 5]^3 mm (twelve triangles) on the plane z = 0 with
 *    origin (0,0,0), u = +x, v = +y: one piece, the eight-point loop of the
 *    square [-5, 5]^2, area 100, centroid (0,0,0), normal (0,0,-1) (v x u),
 *    extents 5, -5, 5, -5 along +u, -u, +v, -v, reach 5 sqrt 2 from the path
 *    point to the corner, and no flag or check.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names Newell direction, centroids, degenerate contours and the millimetre cube cut.
 * @evidence contracts/development/testing.md#behavioral-verification Reads polygon area normals and centres and cuts an explicit twelve-triangle cube with the XY path plane.
 * @evidence contracts/development/testing.md#independent-expectations The polygon coordinates fix signed double-area and centroid. At z = 0 the cube section is a 10 mm square with area 100 and reach 5√2.
 */
export function test_engine_geometry_mesh_path(): void {
  verify();
}
