import { test_engine_geometry_physical_vertices_refusals as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_physical_vertices_refusals.test";

/**
 * `resolveMeshPhysicalVertices` refuses a malformed source correspondence by
 * name ("physicalVertices") instead of falling back to coincidence, and
 * `validateMeshTopology` reports it at the mesh's `physicalVertices` path.
 *
 * Fixture: the unit right triangle with sources 0, 1, 2 (`createPhysicalMesh`),
 * broken one field at a time.
 *
 * Scenarios:
 *
 * 1. A missing position component, a missing vertex reference, source id -1 and
 *    MAX_SAFE_INTEGER + 1, a vertex referring to source -1 or 3, and a second
 *    vertex aliasing the first across the triangle are each refused, and
 *    topology validation names `$model.parts[0].mesh.physicalVertices`.
 * 2. The valid triangle resolves and validates.
 * 3. An empty mesh with a dangling vertex reference still fails validation.
 * 4. Two sources 0.49 nm apart in one cell resolve to one vertex (0, 0); moved to
 *    0.51 nm they cross the grid and are refused.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names malformed sources and path reporting, valid and empty controls, and opposite weld-grid boundary decisions.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the physical resolver and mesh-topology validator on the same broken inputs and checks the precise violation path or successful mapping.
 * @evidence contracts/development/testing.md#independent-expectations Array cardinalities and safe ID/reference ranges come from the written triangle. A 0.49 nm offset stays in the initial cell and 0.51 nm crosses its half-grid boundary.
 */
export function test_engine_geometry_physical_vertices_refusals(): void {
  verify();
}
