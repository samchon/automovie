import { test_motions_compose_trajectory_arm_ended as verify } from "../../../../../packages/motions/src/internal/arm-targeting/test_motions_compose_trajectory_arm_ended.test";

/**
 * The terminal arm reader takes one chain's angles from the final posture
 * of the arm trajectory.
 *
 * The composition holds one posture with both arms and a knee bent.
 *
 * Scenarios:
 *
 * 1. The left arm's ending angles are its upper arm's and forearm's, and no other
 *    bone's.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the left arm's terminal chain and the other pose joints that must be absent from the result.
 * @evidence contracts/development/testing.md#behavioral-verification Calls trajectoryArmGoalBase.ended with a one-posture synthetic action at the authored terminal second, reading only the selected left arm.
 * @evidence contracts/development/testing.md#independent-expectations The input declares left upper arm angles (30, 10, 0) and forearm angles (45, 0, 0). The expected record consists of those two entries.
 */
export function test_motions_compose_trajectory_arm_ended(): void {
  verify();
}
