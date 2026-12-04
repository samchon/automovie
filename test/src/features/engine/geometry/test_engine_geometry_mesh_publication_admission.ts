import { test_engine_geometry_mesh_publication_admission as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_mesh_publication_admission.test";

/**
 * Mesh placement and measurement retain valid empty and represented extreme
 * values while refusing unrepresentable arithmetic, topology addresses and
 * nonpositive options.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names reflection, inverse normals, signed-volume recovery, finite-cell addressing and empty groups.
 * @evidence contracts/development/testing.md#behavioral-verification Measures ordinary and extreme placed meshes, open and closed volumes, typed triangle buffers, and malformed values at all three public boundaries. The assembly also exercises a transformed zero-count group.
 * @evidence contracts/development/testing.md#independent-expectations Reflection reverses triangle order. The inverse of a positive axis scale preserves that axis's normal direction. An axis tetrahedron occupies one sixth of its box. A right isosceles triangle's dimensionless aspect is two at every scale, and a collinear triple on distinct cells has infinite aspect. Empty topology carries zero volume and no edge incidence.
 */
export function test_engine_geometry_mesh_publication_admission(): void {
  verify();
}
