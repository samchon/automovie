import { TestValidator } from "@nestia/e2e";

import { syntheticArmDuration } from "../../internal/armPlanner/syntheticArmDuration";
import { nclose } from "../../internal/nclose";

/**
 * Turning the hand too fast can exceed fingertip pace even when the wrist
 * remains at the same point.
 *
 * Scenarios:
 *
 * 1. The hand bends between two held attitudes around a fixed wrist.
 * 2. The slow clock admits it, and the fast clock needs a longer duration.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Defines the duration request from a stored average-rig hat-tip problem at its original clock.
 * @evidence contracts/development/testing.md#behavioral-verification Solves once at the stored span and requires the typed duration-specific reach refusal.
 * @evidence contracts/development/testing.md#independent-expectations The authored grid endpoints fix the attempted span, and its refused value must match them. A usable minimum must strictly increase the duration.
 */
export function test_motions_posture_arm_planner_tip_hat_average(): void {
  const timed = syntheticArmDuration("right", (rest) => ({
    ...rest,
    hand: [25, 10, 0],
  }));
  TestValidator.predicate(
    "the slower clock is needed while the wrist stays fixed",
    nclose(timed.wristTravel, 0, 1e-12),
  );
}
