import { test_engine_geometry_physical_vertices as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_physical_vertices.test";

/**
 * `resolveMeshPhysicalVertices` maps mesh vertices to physical
 * vertices: source aliases share incidence while independent contact stays
 * distinct.
 *
 * Mesh: positions (0,0,0), (-0,0,0), (0,0,0), (1,0,0), indices 0, 1, 3.
 *
 * Scenarios:
 *
 * 1. Legacy coincidence follows the nanometre grid, signed zero included: labels
 *    "0,0,0" and "1000000000,0,0", vertices 0, 0, 0, 1.
 * 2. With explicit sources (the first two sharing a maximal safe id) the resolved
 *    vertices are 0, 0, 1, 2; editing the returned array does not change the
 *    next resolution.
 * 3. With null legacy vertices after the first, the null cohort forms its own
 *    cells: 0, 1, 1, 2.
 * 4. Two coincident vertices of domains "instance/1" (id 23) and "instance/12" (id
 *    3) stay distinct: 0, 1.
 * 5. An empty explicit population resolves to empty labels and vertices.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names grid identity, declared lineage, null cohort separation, distinct domain IDs and output ownership.
 * @evidence contracts/development/testing.md#behavioral-verification Resolves the same position buffer both by coincidence and with explicit mappings, then tests independent domains and returned array freshness.
 * @evidence contracts/development/testing.md#independent-expectations Signed zero lies in one grid cell. Explicit source equality defines the authored alias, while unrelated domain/source tuples and the separate null cohort remain distinct.
 */
export function test_engine_geometry_physical_vertices(): void {
  verify();
}
