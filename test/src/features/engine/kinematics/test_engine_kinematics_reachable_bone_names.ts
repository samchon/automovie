import { test_engine_kinematics_reachable_bone_names as verify } from "../../../../../packages/engine/src/kinematics/test_engine_kinematics_reachable_bone_names.test";

/**
 * `reachableBoneNames` is the set of bones a walk from the null-parent roots
 * reaches.
 *
 * Scenarios:
 *
 * 1. In hips -> spine -> chest with an orphan leftHand whose parent leftLowerArm
 *    is undeclared, the orphan is not reachable.
 * 2. With no root, or with a parent cycle, nothing is reachable.
 * 3. A topology passed in is read instead of the skeleton, so a bone added
 *    afterwards is absent from that snapshot.
 * 4. A bone declared twice is refused by the topology index.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Covers reachability from roots, orphaned bones, a rootless cycle, topology snapshots and duplicate refusal.
 * @evidence contracts/development/testing.md#behavioral-verification Calls reachableBoneNames with literal parent graphs and with an explicitly prepared topology before and after adding a bone.
 * @evidence contracts/development/testing.md#independent-expectations Only links descending from a declared root are reachable. The orphan and rootless cycle lack such a path, the prepared snapshot lacks the later link, and declaring one name twice is invalid.
 */
export function test_engine_kinematics_reachable_bone_names(): void {
  verify();
}
