import { test_engine_kinematics_decompose_joint_rotation as verify } from "../../../../../packages/engine/src/kinematics/test_engine_kinematics_decompose_joint_rotation.test";

/**
 * `prepareDecomposeJointRotation` reads clinical angles from a rotation about the
 * default axes (flexion +X, twist +Y, abduction +Z).
 *
 * Scenarios:
 *
 * 1. A quarter turn about +X is flexion 90, abduction 0, twist 0.
 * 2. A quarter turn about +Y is twist 90 with the others at 0.
 * 3. The identity is all zeros.
 * 4. Non-unit orthogonal custom axes are normalized: 25 degrees about +Y is twist
 *    25 under axes of lengths 2, 3 and 4.
 * 5. A 125-degree distal turn selects 125 within the elbow domain and 55 on
 *    the principal chart. A reversed frame with neutral 20 reads -105.
 * 6. A quarter turn about the custom abduction axis is gimbal lock.
 * 7. Seeded unit rotations preserve their orientations through a round trip.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Covers the default and custom clinical axes, alternate branches, framed rotations, gimbal lock and round-trip consistency.
 * @evidence contracts/development/testing.md#behavioral-verification Calls prepared joint rotation readers on analytic axis turns, known alternate angles and seeded compositions. The composed round trips are a separate reversible-property check.
 * @evidence contracts/development/testing.md#independent-expectations Cardinal quarter turns isolate flexion and twist. Scaling orthogonal axes does not change the angular answer. The fixture's wide and principal charts distinguish 125 degrees from its 55-degree alternate representation.
 */
export function test_engine_kinematics_decompose_joint_rotation(): void {
  verify();
}
