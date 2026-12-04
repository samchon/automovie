import { test_engine_geometry_subdivision_refusals as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_subdivision_refusals.test";

/**
 * `subdivideSurface` refuses every cage it cannot subdivide, each one property
 * away from a cage that subdivides.
 *
 * Fixture: two unit quads sharing the edge 1-4, one UV per vertex, a crease 1-4
 * of sharpness 2.5.
 *
 * Scenarios:
 *
 * 1. The cage, and its crease at sharpness 0 (reversed) and 10, subdivide twice to
 *    32 quads.
 * 2. Six levels, the cap, turn one quad into 4^6.
 * 3. No face, a two-corner face, a corner indexing vertex 9 and a repeated vertex
 *    are refused by their own diagnostics.
 * 4. An edge in three faces, two faces traversing an edge the same way, an unused
 *    vertex and two fans meeting at one vertex are refused.
 * 5. One quad and its reverse vanish their limit normals ("limit normal at
 *    vertex").
 * 6. Depths outside the supported range refuse before refinement. A triangle
 *    generates three quads at level one.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names valid sharpness and levels, level-one nonquad refinement, and malformed levels, topology and vanished normals.
 * @evidence contracts/development/testing.md#behavioral-verification Subdivides valid cages and individually broken variants, checking face counts and named failure causes.
 * @evidence contracts/development/testing.md#independent-expectations Each quad yields four children per step, giving 32 faces for two steps on two quads and 4⁶ at the cap. Oriented edges and connected one-rings are required.
 */
export function test_engine_geometry_subdivision_refusals(): void {
  verify();
}
