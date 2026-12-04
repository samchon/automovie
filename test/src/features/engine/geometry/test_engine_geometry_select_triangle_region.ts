import { test_engine_geometry_select_triangle_region as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_select_triangle_region.test";

/**
 * `selectTriangleRegion({ indices, boundary })` selects the source triangles an
 * oriented loop of vertices encloses, by connectivity alone.
 *
 * Fixtures: an annulus of ten triangles, the inner square 0-1-2-3 (triangles 0
 * and 1) inside the outer square 4-5-6-7; the tetrahedron (0,2,1), (0,1,3),
 * (1,2,3), (2,0,3); a 3 x 3 periodic torus grid.
 *
 * Scenarios:
 *
 * 1. The inner loop selects triangles 0 and 1, the outer loop all ten; the inner
 *    loop reversed is refused ("outside free edge"), and a lone triangle's loop
 *    against its winding ("oriented region boundary").
 * 2. On the tetrahedron, the loop 0-2-1 selects face 0 and the loop 1-2-0 the
 *    other three.
 * 3. A cycle round the torus is refused ("separate one connected surface patch").
 * 4. Boundaries [], [0,1], [0,1,2,0], [0,2,4] and [0,1,-1], and sources of two
 *    indices, a degenerate triangle, index -1, a flipped neighbour and a
 *    three-face edge, are refused ("region").
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names oriented connectivity, complement selection, nonseparating cycles and malformed topology.
 * @evidence contracts/development/testing.md#behavioral-verification Queries index-only annulus, tetrahedron and torus connectivity and compares exact selected ordinals and refusal conditions.
 * @evidence contracts/development/testing.md#independent-expectations The inner square's edges enclose faces 0 and 1. Reversing the tetrahedron loop selects the complement. The torus loop cannot separate a patch.
 */
export function test_engine_geometry_select_triangle_region(): void {
  verify();
}
