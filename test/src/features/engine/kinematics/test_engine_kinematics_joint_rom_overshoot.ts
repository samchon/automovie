import { test_engine_kinematics_joint_rom_overshoot as verify } from "../../../../../packages/engine/src/kinematics/test_engine_kinematics_joint_rom_overshoot.test";

/**
 * A prepared joint scorer applies actual degree distances for every candidate
 * while sharing only its fixed constraint and clinical frame.
 *
 * Scenarios:
 *
 * 1. Box endpoints contribute no fault; crossing a lower or upper endpoint adds
 *    its distance, immobile axes add their magnitude, and null angles remain
 *    undriven even when a numeric zero would lie outside the box.
 * 2. A combined swing cap sees a null axis as zero rotation and adds to box
 *    overshoot. Candidate A/B/A reads cannot retain the previous answer.
 * 3. For cardinal F=X, A=Y, T=Z with clinical twist 10-rigTwist, pure swing 60
 *    exceeds a 45-degree reach by 15 and clinical twist 40 exceeds its upper
 *    bound 15 by 25. Together they score 40, independently of Euler boxes.
 * 4. Nonfinite gated candidates score Infinity before basis admission. Null
 *    constraints read no coordinate and score zero even for such input.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Covers prepared box, cone and physical swing/twist scores, live A/B/A inputs and unneeded fields under null constraints.
 * @evidence contracts/development/testing.md#behavioral-verification Prepares scores with the stated constraint and clinical frame, then applies actual candidate angles and rotations repeatedly.
 * @evidence contracts/development/testing.md#independent-expectations Expected faults are degree distances from the stated endpoints and caps. Swing 60 exceeds 45 by 15 and clinical twist 40 exceeds 15 by 25. Null constraints require zero even when numeric fields are nonfinite.
 */
export function test_engine_kinematics_joint_rom_overshoot(): void {
  verify();
}
