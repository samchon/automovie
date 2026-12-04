import { test_engine_geometry_mesh_crossings as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_mesh_crossings.test";

/**
 * `AutoMovieEngineMeshCrossingQuery.measure` lists the triangles of one mesh
 * pierced by the other, decided by a piercing edge (not nearness or a plane);
 * coplanar overlap is reported with `coplanar`, the complete-pair option keeps
 * every pair and the default a single witness.
 *
 * Reference: the unit right triangle F = (0,0,0), (1,0,0), (0,1,0). Every
 * expectation follows from the coordinates.
 *
 * Scenarios:
 *
 * 1. A blade through F's interior crosses once, either way round; lifted clear, or
 *    piercing the plane at (5, 5) beside F, it does not.
 * 2. A corner 1 mm under the plane crosses; 1 mm over, resting on F, or sharing
 *    F's whole edge, it does not.
 * 3. Coplanar overlap is `coplanar: true`; coplanar with overlapping bounds but no
 *    shared area (x + y >= 1.8), or far apart, is nothing.
 * 4. No index buffer means consecutive triples; a short position buffer, two
 *    indices or index 9 refuse ("complete triangle buffers"); an empty mesh on
 *    either side has nothing.
 * 5. Ordinals follow the first mesh's triangle order (the pierced triangle is its
 *    second) and the first mesh is not mutated.
 * 6. A neighbour sharing F's corner (1,0,0) and bending gently away, in each
 *    rotation of its corners, and a recorded pair of skin triangles sharing a
 *    corner, do not cross; a neighbour folding back through F does.
 * 7. Complete mode over two thin blades at x = 0.2 and 0.6 and one flat triangle
 *    names all three; the default and `allPairs: false` one; lifted 3 in z,
 *    none.
 * 8. Interior tolerance 1e-9 in both modes: a 1e-13 endpoint or edge perturbation
 *    is contact, a 1e-6 one crosses; tolerance 0 is the default; -1 and 0.5
 *    refuse ("a [0, 0.5) value").
 * 9. Preparation and querying reject a triangle index past the vertex count.
 * 10. Lifting the target above the subject in a refit clears the crossing while the
 *     original query keeps reporting the same witness.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names piercing versus touch, coplanar and complete modes, input failures and independent refit results.
 * @evidence contracts/development/testing.md#behavioral-verification Queries made triangles and prepared/refitted source buffers, measuring witness flags, ordinal/count, tolerance transitions and malformed input.
 * @evidence contracts/development/testing.md#independent-expectations A penetrating edge must meet the interior of the known unit right triangle. The moved and near-edge cases straddle that boundary. Lifting the refit clears the original crossing.
 */
export function test_engine_geometry_mesh_crossings(): void {
  verify();
}
