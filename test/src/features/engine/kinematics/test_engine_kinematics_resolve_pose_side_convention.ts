import { test_engine_kinematics_resolve_pose_side_convention as verify } from "../../../../../packages/engine/src/kinematics/test_engine_kinematics_resolve_pose_side_convention.test";

/**
 * Pins that every paired humanoid joint's clinical angle means the same
 * anatomical motion on the left and the right, through
 * `AutoMovieEngineHumanoidJointAxes` and `AutoMovieEngineHumanoidRestFrame`.
 *
 * The rig is synthetic: every bone in the canonical T-pose with an identity
 * rest rotation, so each bone's world rotation is its joint's articulation
 * alone. The expected directions are anatomy read in that pose, not
 * measurements.
 *
 * Scenarios:
 *
 * 1. For each joint and axis, a clinical value 30 past neutral on the left bone
 *    turns the left probe vector toward the anatomical direction of the named
 *    motion: forward for shoulder, elbow and hip flexion, up for arm raises and
 *    external rotation, toward the palm for wrist and finger flexion, outward
 *    for hip abduction, hip external rotation, eversion and toe-out.
 * 2. The same clinical value on the right bone gives the mirror image of the left
 *    rotation across the body's midplane, so the right probe turns the mirrored
 *    way and the motion is the same.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Covers handed clinical signs across paired joints without treating the synthetic T-pose as a human measurement.
 * @evidence contracts/development/testing.md#behavioral-verification Reads world rotations for named joint-axis cases from a prepared identity-rest rig, then compares its rotated probes with specified anatomical directions.
 * @evidence contracts/development/testing.md#independent-expectations The anatomical signs are explicitly assigned to named motions in the T-pose. Reflecting the left probe across the body's midplane supplies the expected common clinical meaning on the right.
 */
export function test_engine_kinematics_resolve_pose_side_convention(): void {
  verify();
}
