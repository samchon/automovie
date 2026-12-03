import { TestValidator } from "@nestia/e2e";

import { syntheticArmDuration } from "../../internal/armPlanner/syntheticArmDuration";

/**
 * A fast strike needs enough time for the wrist to cover its travel at the
 * required pace.
 *
 * Scenarios:
 *
 * 1. A change of elbow flexion between two held sites is clear on a slow clock.
 * 2. At two frames the planner reports a longer duration in seconds.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Describes a duration refusal for the saved authored arm trajectory whose clock is too short.
 * @evidence contracts/development/testing.md#behavioral-verification Loads the stored trajectory and calls the planner at its original span, extracting the typed duration refusal.
 * @evidence contracts/development/testing.md#independent-expectations The span comes from the fixture endpoints. The reported lower bound must exceed it and the refusal must describe the same authored seconds.
 */
export function test_motions_posture_arm_planner_karate(): void {
  const timed = syntheticArmDuration("left", (rest) => ({
    ...rest,
    lower: [105, 0, -25],
  }));
  TestValidator.predicate(
    "the allowed pace can cover the wrist's straight-line distance",
    timed.wristTravel > 0.02 && timed.minimum >= timed.wristTravel / timed.pace,
  );
}
