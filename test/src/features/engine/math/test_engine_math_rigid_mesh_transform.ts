import { test_engine_math_rigid_mesh_transform as verify } from "../../../../../packages/engine/src/math/test_engine_math_rigid_mesh_transform.test";

/**
 * Rigid registration must recover rotation direction, including a half turn.
 * Scenarios:
 *
 * 1. An asymmetric tetrahedron follows analytic coordinate permutations and
 *    translation.
 * 2. Uniform contraction cannot change the recovered body's scale.
 * 3. Planar, collinear and collapsed correspondence retain a proper rigid
 *    solution.
 * 4. Reflection retains nonzero residual, and caller buffers are unchanged.
 * 5. Tiny and large coordinate units retain the same analytic rotation.
 * 6. A large translation of integer points leaves the centered covariance and
 *    recovered quarter turn unchanged.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Covers proper rigid fits across coordinate scales, rank deficiency, translation, ownership and reflection or scale limits.
 * @evidence contracts/development/testing.md#behavioral-verification Calls fitRigidMeshTransform on corresponding point buffers and applies the returned centered rigid transformation. It compares snapshots and probes isotropic scaling and a large translated target.
 * @evidence contracts/development/testing.md#independent-expectations Coordinate permutations and signs are analytic rotations. Centered symmetric axes expose prohibited scale, and a reflection cannot match a proper rotation. Explicit translations and a known quarter-turn quaternion remain references under rank deficiency and rescaling.
 */
export function test_engine_math_rigid_mesh_transform(): void {
  verify();
}
