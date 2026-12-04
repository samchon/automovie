import { test_engine_kinematics_resolve_pose_map as verify } from "../../../../../packages/engine/src/kinematics/test_engine_kinematics_resolve_pose_map.test";

/**
 * Resolve a sparse bone demand at canonical slots through a prepared rig.
 *
 * Scenarios:
 *
 * 1. Request a head twice alongside a detached hand and a cyclic jaw. A hidden
 *    spine turns the head's offset, and the pose root translates the head.
 * 2. Read another pose and check that both reads own their transforms.
 * 3. Reverse invalid joints on pruned bones and observe the first refusal.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the demand, hidden ancestor, pose root, fresh output and ordered refusals.
 * @evidence contracts/development/testing.md#behavioral-verification Reads canonical slots from a literal rig through prepareResolvePoseMap.
 * @evidence contracts/development/testing.md#independent-expectations The last spine twist turns its child's +X offset into -Z. Each unusable basis fails at its own zero axis.
 */
export function test_engine_kinematics_resolve_pose_map(): void {
  verify();
}
