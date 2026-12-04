import { test_engine_geometry_refine_subdivision as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_refine_subdivision.test";

/**
 * One Catmull-Clark step: `refineSubdivisionPoints(topology, positions)` emits
 * vertex, edge and face points in that order with the vertex masks used, and
 * `refineSubdivisionStencils(topology, source)` composes the same step with
 * sparse affine stencils.
 *
 * Fixture: the unit square quad, and the 3 x 3 vertex grid of four unit quads
 * with its centre vertex 4 raised to z = 1.
 *
 * Scenarios:
 *
 * 1. The square: corners on two boundary edges take the crease rule, (0.125,
 *    0.125), (0.875, 0.125), (0.875, 0.875), (0.125, 0.875); edge points are
 *    the midpoints; the face point is (0.5, 0.5); vertex 0's mask is 3/4 with
 *    1/8 on both edges.
 * 2. The grid: the centre's new z is 1/2 + 4 x 1/16 x 1/4 = 0.5625 and each
 *    interior edge point (1 + 0 + 1/4 + 1/4) / 4 = 0.375.
 * 3. The square's stencils from unit sources: the face row is 1/4 on each corner,
 *    edge 0 is 1/2 on vertices 0 and 1, vertex 0 is 3/4, 1/8, 1/8.
 * 4. On the grid, stencils applied to the positions equal the refined points
 *    within 1e-15.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names point and stencil order, boundary crease masks and a raised interior grid witness.
 * @evidence contracts/development/testing.md#behavioral-verification Refines the square and grid through both point and stencil routes, then applies the generated sparse rows to actual source positions.
 * @evidence contracts/development/testing.md#independent-expectations Crease corners use weights 3/4, 1/8 and 1/8. Face and edge averages determine the explicit square rows, and the raised centre gives 0.5625.
 */
export function test_engine_geometry_refine_subdivision(): void {
  verify();
}
