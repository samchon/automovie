import { test_engine_geometry_signed_mesh_refusals as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_signed_mesh_refusals.test";

/**
 * `createSignedMeshQuery` refuses a surface it cannot measure, and a query that
 * is not an xyz point, instead of returning a misleading distance.
 *
 * Scenarios:
 *
 * 1. An octahedron with no positions and no indices, with a single position
 *    component, with two indices, with an index 99 beyond the vertices, with
 *    the triangle (0,0,0) collapsed, with two coincident opposed triangles on
 *    one base, and with a sliver whose third vertex is 1e-12 off the edge, is
 *    refused with a message naming "Signed".
 * 2. The octahedron scaled by 1e100 and by 1e200, whose squares overflow, is
 *    refused likewise.
 * 3. Malformed query length and finite distance arithmetic overflow are refused.
 * 4. Omitting the boundary mode gives the same result as explicit closed mode.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names invalid topology, unusable numerical scales, malformed points and admitted boundary modes.
 * @evidence contracts/development/testing.md#behavioral-verification Creates queries on empty, collapsed, opposed, sliver and extreme inputs, then exercises point cardinality and overflow failures.
 * @evidence contracts/development/testing.md#independent-expectations A signed distance needs complete oriented triangles and an XYZ query. The named scale products cannot produce representable distances for those cases.
 */
export function test_engine_geometry_signed_mesh_refusals(): void {
  verify();
}
