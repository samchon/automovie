import { test_engine_kinematics_hinged_arm_admission as verify } from "../../../../../packages/engine/src/kinematics/test_engine_kinematics_hinged_arm_admission.test";

/**
 * A hinge reports its geometric shortfall, and a placed pole continues from a
 * positive tolerance.
 *
 * Scenarios:
 *
 * 1. Two one-metre segments aimed five metres down reach two metres and report a
 *    shortfall of three metres in either entry.
 * 2. A legal placed pole accepts a positive tolerance.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the hinge shortfall and placed-pole continuation cases.
 * @evidence contracts/development/testing.md#behavioral-verification Exercises the public branch and articulation entries directly, with and without a prepared target.
 * @evidence contracts/development/testing.md#independent-expectations The sum of two segment lengths gives the far target's shortfall.
 */
export function test_engine_kinematics_hinged_arm_admission(): void {
  verify();
}
