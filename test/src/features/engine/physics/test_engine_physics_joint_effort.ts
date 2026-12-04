import { test_engine_physics_joint_effort as verify } from "../../../../../packages/engine/src/physics/test_engine_physics_joint_effort.test";

/**
 * `physicalJointEffort` scales a body's effort by a joint's compliance until
 * its softening deadline.
 *
 * Base: effort 0.8, time 1 s, compliance 0.25.
 *
 * Scenarios:
 *
 * 1. Without a deadline the joint takes the effort 0.8; an explicit per-joint
 *    fraction 0.5 replaces it.
 * 2. At 1 s an end of 1.2 s keeps the compliant effort at 0.2. An end of 1 s restores the base effort of 0.8.
 * 3. A deadline already passed (0.999) restores the full effort 0.8.
 * 4. A recovery fraction of 0.5 multiplies independently: 0.8 x 0.5 x 0.25.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Defines base and explicit joint effort with compliance through an inclusive softening deadline and independent recovery scale.
 * @evidence contracts/development/testing.md#behavioral-verification Reads effort at 1 s with an absent, future, equal and passed deadline and a separate recovery fraction.
 * @evidence contracts/development/testing.md#independent-expectations Base 0.8 times compliance 0.25 yields 0.2 through the deadline. After 0.999 s it is restored, and independent recovery 0.5 multiplies both values.
 */
export function test_engine_physics_joint_effort(): void {
  verify();
}
