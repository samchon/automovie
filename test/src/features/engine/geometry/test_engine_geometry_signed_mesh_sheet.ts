import { test_engine_geometry_signed_mesh_sheet as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_signed_mesh_sheet.test";

/**
 * `createSignedMeshQuery(mesh, { boundary: "open" })` reads an
 * oriented sheet's sides, reporting where the nearest feature lies on its rim.
 *
 * Fixture: the upper half of the unit octahedron, four faces on the square rim
 * |x| + |z| = 1 at y = 0.
 *
 * Scenarios:
 *
 * 1. Under the cap (0, 0.5, 0) is negative; above the apex (0, 2, 0) is 1 away at
 *    the vertex; beside a rim edge (0.55, 0.05, 0.55) reads that edge at 0.15 /
 *    sqrt 3 with its single face normal (1, 1, 1) / sqrt 3, on the rim; a rim
 *    vertex (1.2, -0.1, 0) is on the rim, the apex and an interior face point
 *    are not.
 * 2. The closed contract refuses the sheet ("paired oppositely wound"); in open
 *    mode a reversed face or a third face on an edge is still refused ("singly
 *    or oppositely paired").
 * 3. The whole octahedron read as a sheet answers as it does closed, and never
 *    on a rim.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names sheet-side signs, rim versus interior features, closed-contract failure and wrong face incidence.
 * @evidence contracts/development/testing.md#behavioral-verification Measures an open half-octahedron in open and closed modes, checking actual edge and vertex results and trying invalid adjacency.
 * @evidence contracts/development/testing.md#independent-expectations The authored rim lies in y = 0 and the apex is its non-rim extremum. The face plane gives the stated normal and projection distance.
 */
export function test_engine_geometry_signed_mesh_sheet(): void {
  verify();
}
