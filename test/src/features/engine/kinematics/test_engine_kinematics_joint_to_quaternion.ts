import { test_engine_kinematics_joint_to_quaternion as verify } from "../../../../../packages/engine/src/kinematics/test_engine_kinematics_joint_to_quaternion.test";

/**
 * `jointToQuaternion` composes clinical joint angles into a rotation about the
 * default axes: flexion about +X, twist about +Y, abduction about +Z.
 *
 * Scenarios:
 *
 * 1. Flexion 90 alone is (sin 45, 0, 0, cos 45).
 * 2. Twist 90 alone is (0, sin 45, 0, cos 45).
 * 3. Abduction 90 alone is (0, 0, sin 45, cos 45).
 * 4. Null angles are the identity.
 * 5. Flexion 90 with twist 90 composes twist onto flexion, Y90 times X90: (0.5,
 *    0.5, -0.5, 0.5), a unit quaternion.
 * 6. Non-unit orthogonal custom axes are normalized: flexion 30 about (0, 2, 0) is
 *    (0, sin 15, 0, cos 15).
 *
 * @evidence contracts/development/common.md#meaningful-documentation Covers clinical default axes, null angles, composition order and normalization of a custom axis.
 * @evidence contracts/development/testing.md#behavioral-verification Calls jointToQuaternion on independent flexion, twist and abduction cases and on a combined rotation.
 * @evidence contracts/development/testing.md#independent-expectations Quarter turns give sin and cos of 45 degrees on the expected axis. Hamilton multiplication of Y90 times X90 gives (0.5, 0.5, -0.5, 0.5). The custom axis direction retains the 30-degree half-angle.
 */
export function test_engine_kinematics_joint_to_quaternion(): void {
  verify();
}
