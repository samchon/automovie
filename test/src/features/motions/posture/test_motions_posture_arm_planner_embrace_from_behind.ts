import { checkPairedArmPlannerSpeed } from "../../internal/armPlanner/checkPairedArmPlannerSpeed";

/**
 * Reduce the behind-partner embrace's speed refusal to a paired grasp on
 * translating sites with a rigid partner marker.
 *
 * Scenarios:
 *
 * 1. An authored elbow overshoot fits both contacts but exceeds wrist pace.
 * 2. The repaired pair keeps the original clock, both contact discs, its
 *    speed bound, swept clearance, distal ranges at 5 ms and C2 joins.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Explains the moving paired contact and the fixed-clock speed repair.
 * @evidence contracts/development/testing.md#behavioral-verification The typed two-arm solve repairs a refused laid route and reads its actual playback against the authored sites.
 * @evidence contracts/development/testing.md#independent-expectations The authored elbow overshoot crosses the fixed pace while inside the disc. Authored site positions, limits and a quintic stencil constrain repaired playback.
 */
export function test_motions_posture_arm_planner_embrace_from_behind(): void {
  checkPairedArmPlannerSpeed("partner");
}
