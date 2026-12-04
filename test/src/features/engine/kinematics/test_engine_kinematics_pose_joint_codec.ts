import { test_engine_kinematics_pose_joint_codec as verify } from "../../../../../packages/engine/src/kinematics/test_engine_kinematics_pose_joint_codec.test";

/**
 * `AutoMovieEngineKinematics.preparePoseJointCodec(rig?)` maps a joint's clinical
 * angles to its bone-local rotation and back on one rig, and says whether a
 * joint is free about all three axes;
 * `AutoMovieEngineKinematics.indexPoseJoints(pose)` indexes a pose's angle
 * triples.
 *
 * Scenarios:
 *
 * 1. Without a rig, (30, 20, 10) degrees round-trips through its rotation within
 *    1e-9, and every joint is a ball.
 * 2. On a rig whose hips declare a box with all three axes free, the hips are a
 *    ball; the spine declaring a zero twist range is not.
 * 3. `index` keeps the last duplicate and reads null angles as 0.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Covers clinical angle conversion, free versus gated joints, prepared identity and duplicate indexing.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the codec with and without an authored rig, prepares it for repeated access and indexes a pose with repeated bones and null fields.
 * @evidence contracts/development/testing.md#independent-expectations The input triple is the round-trip reference. A fully free box admits all three axes while zero twist does not. The later duplicate supplies the retained values and null fields map to zero.
 */
export function test_engine_kinematics_pose_joint_codec(): void {
  verify();
}
