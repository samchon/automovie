import { test_engine_geometry_signed_mesh_features as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_signed_mesh_features.test";

/**
 * `createSignedMeshQuery` reads the nearest face, edge or vertex of the
 * actual solid, its closest point, unit pseudonormal and oriented distance.
 *
 * Fixtures: the unit octahedron |x| + |y| + |z| = 1; the L of three unit voxels
 * at (0,0,0), (1,0,0) and (0,1,0).
 *
 * Scenarios:
 *
 * 1. Octahedron: (0.5, 0.5, 0.5) and (0.2, 0.2, 0.2) meet the face x + y + z = 1
 *    at (1/3, 1/3, 1/3), at +0.5 / sqrt 3 and -0.4 / sqrt 3; (0.7, 0.7, 0) meets
 *    the edge at (0.5, 0.5, 0), sqrt 0.08 away; (+-2, 0, 0) meet the vertex
 *    (+-1, 0, 0), 1 away; the unsigned distance is the absolute value, and the
 *    normal is unit.
 * 2. Boundary points (1,0,0), (0.5,0.5,0) and (0.25,0.25,0.5) are at distance 0.
 * 3. The L's concave edge at (1, 1, z): its inner bisector (0.9, 0.9, 0.5) reads
 *    the edge at -sqrt 0.02; the notch (1.1, 1.1, 0.5) is outside at 0.1.
 * 4. The octahedron wound inside out reads (2, 0, 0) at -1.
 * 5. Overwriting the source buffers or a returned hit changes no later reading.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names closest feature types, signed geometry, concavity, reversed winding and snapshot ownership.
 * @evidence contracts/development/testing.md#behavioral-verification Queries actual octahedron and voxel-solid surfaces at authored points and checks returned coordinates, normals and distance signs.
 * @evidence contracts/development/testing.md#independent-expectations Projection onto x+y+z=1 gives the face point (1/3,1/3,1/3). Closest edge and vertex coordinates follow from the same unit planes, and the voxel notch supplies a concave control.
 */
export function test_engine_geometry_signed_mesh_features(): void {
  verify();
}
