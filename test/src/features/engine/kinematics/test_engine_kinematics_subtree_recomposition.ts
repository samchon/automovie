import { test_engine_kinematics_subtree_recomposition as verify } from "../../../../../packages/engine/src/kinematics/test_engine_kinematics_subtree_recomposition.test";

/**
 * Prepared rig demands and fixed-source overlays agree with full composition.
 *
 * Scenarios:
 *
 * 1. The rows are the rig's depth-first pre-order, not its declaration order.
 * 2. One shared rig reads a sequence of whole poses: an edit to a forearm, then to
 *    its parent upper arm, then a right-hand edit with the left arm restored,
 *    then a moved root. Each read equals a fresh rig's full composition,
 *    including the descendants of an edited mid-chain bone.
 * 3. On one pose the rig serves a left-hand demand and then a right-hand demand,
 *    and a later left-arm edit leaves the right-hand demand identical.
 * 4. A fixed-source overlay answers forearm edits, an empty edit list that
 *    restores the source, and an upper-arm edit, each identical to a full
 *    composition of the merged pose.
 * 5. An overlay snapshots a moved source, admits off-demand edits, and keeps
 *    disjoint and overlapping branches independent across nested reads.
 * 6. Returned frames are fresh and an interrupted edit leaves the source intact.
 */
export function test_engine_kinematics_subtree_recomposition(): void {
  verify();
}
