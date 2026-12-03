import { checkPairedArmPlannerSpeed } from "../../internal/armPlanner/checkPairedArmPlannerSpeed";

/**
 * Reduce the ring placement's fixed-clock speed refusal to a paired grasp
 * with a site carried by the opposite forearm.
 *
 * Scenarios:
 *
 * 1. The laid route keeps its site disc but exceeds the wrist speed limit.
 * 2. The paired solve keeps the carried site on the original clock and stays
 *    within speed, clearance and distal joint bounds through C2 joins.
 * 3. The carried site moves far enough to expose a stationary world-space grasp.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Explains speed repair for a pair and the movable contact carried by a forearm.
 * @evidence contracts/development/testing.md#behavioral-verification The typed two-arm solve repairs a refused laid route and reads its actual arm and hand playback.
 * @evidence contracts/development/testing.md#independent-expectations Local target coordinates, the fixed wrist pace, joint ranges at 5 ms and derivative continuity provide bounds independent of solve success.
 */
export function test_motions_posture_arm_planner_slip_ring(): void {
  checkPairedArmPlannerSpeed("forearm");
}
