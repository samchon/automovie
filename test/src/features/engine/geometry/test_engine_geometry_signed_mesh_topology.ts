import { test_engine_geometry_signed_mesh_topology as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_signed_mesh_topology.test";

/**
 * `createSignedMeshQuery` signs distances only on a closed, oriented
 * manifold, vertex links included.
 *
 * Fixture: the unit octahedron (|x| + |y| + |z| = 1) at x = 0, and copies at x
 * = 3 and x = 2.
 *
 * Scenarios:
 *
 * 1. The octahedra at 0 and 3 in one mesh (the second's triangles listed first):
 *    both centres are inside; (1.5, 0, 0) is outside at distance 0.5, and of
 *    its two equal nearest points the lower source ordinal, (2, 0, 0), wins.
 * 2. The octahedron unindexed (every corner repeated per face) welds and reads
 *    (2, 0, 0) at distance 1; so does it with an unused position appended.
 * 3. Without its first face, with its first face reversed, or with that face
 *    repeated it is refused ("paired oppositely wound"); touching its copy at
 *    x = 2 at one vertex it is pinched ("disconnected surface fans").
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names disconnected solids, lower ordinal ties, implicit welding and invalid boundary or vertex links.
 * @evidence contracts/development/testing.md#behavioral-verification Builds and queries octahedra with indexed and unindexed buffers, then rejects removed, reversed, duplicated and pinched configurations.
 * @evidence contracts/development/testing.md#independent-expectations The midpoint between the two disjoint solids is 0.5 from each. Coincident repeated corners of one unindexed solid weld. A point-only join gives disconnected vertex fans.
 */
export function test_engine_geometry_signed_mesh_topology(): void {
  verify();
}
