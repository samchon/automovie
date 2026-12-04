import { test_engine_math_tetrahedralize_delaunay as verify } from "../../../../../packages/engine/src/math/test_engine_math_tetrahedralize_delaunay.test";

/**
 * `tetrahedralizeDelaunay` fills the convex hull of the points with tetrahedra
 * on those points only (Bowyer–Watson from an enclosing tetrahedron whose
 * corners are dropped), after joggling each point by at most 30000 ulps of the
 * largest coordinate so no four lie on one sphere.
 *
 * Scenarios:
 *
 * 1. The four corners of the unit right tetrahedron give exactly that one
 *    tetrahedron, volume 1/6, each corner neighbouring the other three.
 * 2. Adding its interior point (1/4, 1/4, 1/4) splits it into four, still filling
 *    1/6.
 * 3. The eight corners of the unit cube fill volume 1 with tetrahedra all of one
 *    orientation and nonzero volume.
 * 4. Every joggled point stays within 30000 ulps of 1 of its input.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Covers a single tetrahedron, an interior split, consistently oriented cube fill and bounded joggle.
 * @evidence contracts/development/testing.md#behavioral-verification Calls tetrahedralizeDelaunay on explicit points and derives volumes from returned geometry. It calls delaunayNeighbours on the one-simplex result.
 * @evidence contracts/development/testing.md#independent-expectations The unit right tetrahedron has volume one sixth and every distinct pair of corners shares an edge. Adding one interior vertex gives four subvolumes with the same total. Determinants and the independently set 30,000-ulp component limit constrain the cube mesh.
 */
export function test_engine_math_tetrahedralize_delaunay(): void {
  verify();
}
