import { test_engine_geometry_mesh_components as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_mesh_components.test";

/**
 * `countMeshComponents` counts triangle connectivity by shared indices, not by
 * coincident positions.
 *
 * Scenarios:
 *
 * 1. Triangles (0,1,2) and (1,3,2) share indices: one component.
 * 2. Two triangles with disjoint indices and positions: two components.
 * 3. Two triangles at the same positions but with separate indices: two
 *    components.
 * 4. A fourth, unused vertex adds no component to one used triangle: one.
 * 5. No triangle: zero.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Describes shared-index connectivity, repeated positions, unused vertices and empty meshes.
 * @evidence contracts/development/testing.md#behavioral-verification Counts components of explicit index buffers with shared, disjoint and geometrically coincident faces.
 * @evidence contracts/development/testing.md#independent-expectations Connectivity follows the incident vertex indices of triangles. Unused vertices contribute no face component and coincident positions do not identify indices.
 */
export function test_engine_geometry_mesh_components(): void {
  verify();
}
