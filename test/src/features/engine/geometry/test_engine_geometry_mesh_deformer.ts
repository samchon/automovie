import { test_engine_geometry_mesh_deformer as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_mesh_deformer.test";

/**
 * `createMeshDeformer` applies compact-field influences to a mesh, moving each
 * vertex by displacement (1 - |x - c|^2 / r^2)^3 and transforming normals by
 * the map's inverse transpose, keeping unit normals where the geometry stays
 * representable.
 *
 * Scenarios:
 *
 * 1. Stretching the XY triangle (0,0,0), (1,0,0), (0,1,0) along X by 1e150 and by
 *    1e155 keeps its +Z unit normals (0,0,1) even though the cofactor magnitude
 *    exceeds what squares in Float64; a mesh without normals stays without.
 * 2. A field and its sample scaled together keep the normalized displacement and
 *    unit normal: at half radius the height over radius is 27 / 640 for amount
 *    0.1 (derivative -6 (3/4)^2 (1/2) (1/10) = -27/160 per radius) at radii 1,
 *    1e-200 and 1e160; amount 0 is the identity, and the centre keeps zero
 *    slope.
 * 3. Unit z displacement, radius 2, on points x = 0, 1, 2, 3: heights 1, 27/64, 0,
 *    0; the normal at x = 1 is (27/32, 0, 1) normalized (slope -27/32).
 *    Changing the field after compiling changes nothing; the input mesh is
 *    unchanged and its indices, UVs and skin are passed through.
 * 4. The six support poles (+-2 on each axis) and the diagonals (1.6, 1.6, 0),
 *    inside the bounding box but outside the ellipsoid, stay put; no fields is
 *    the identity; no normals stays null; an empty mesh stays empty.
 * 5. Radii (0, 2, 2) and (-1, 2, 2) ("finite vectors and strictly positive
 *    radii"), local x stretches -2 and -1, a MAX_VALUE stretch and two
 *    MAX_VALUE displacements ("local surface orientation") are refused; stretch
 *    -0.99 is admitted.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names extreme finite stretch and gradient scale, compact support, buffer ownership and rejected orientation inputs.
 * @evidence contracts/development/testing.md#behavioral-verification Deforms real triangles and vertices through compiled fields, then reads coordinates, normals and pass-through data before and after input edits.
 * @evidence contracts/development/testing.md#independent-expectations The written cubic falloff is 27/64 at half radius. Its derivative yields the expected tilted normal. Outside the ellipsoid the field is zero.
 */
export function test_engine_geometry_mesh_deformer(): void {
  verify();
}
