import { test_engine_geometry_tessellate as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_tessellate.test";

/**
 * `tessellate` emits well-formed mesh data for every primitive, and
 * `tessellateToMesh` adapts it to a full mesh.
 *
 * Scenarios:
 *
 * 1. A 0.4 x 0.6 x 0.2 box has six quad faces with their own four vertices: 24
 *    vertices and 36 indices, every vertex within (0.2, 0.3, 0.1) of the
 *    origin.
 * 2. A sphere of radius 0.5 has complete matching position and normal arrays,
 *    every position at distance 0.5 and every normal of length 1 within 1e-6.
 * 3. For a box, sphere, cylinder, cone, plane and capsule: positions come in
 *    triples, one normal per position, indices in triangles, a non-empty mesh,
 *    and every index inside the vertex range.
 * 4. `tessellateToMesh` of a unit box has 72 position floats, 36 indices and a
 *    null skin.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names fixed box and sphere lattices, indexed primitive coverage and the mesh adapter.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the public geometry owner for all six primitive kinds and checks emitted positions, normals, index membership and adapter fields.
 * @evidence contracts/development/testing.md#independent-expectations Six separately shaded quad faces give 24 vertices and 36 indices. Sphere positions must lie at radius 0.5 and its normals must be unit vectors.
 */
export function test_engine_geometry_tessellate(): void {
  verify();
}
