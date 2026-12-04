import { test_engine_kinematics_hinged_arm_near_steps as verify } from "../../../../../packages/engine/src/kinematics/test_engine_kinematics_hinged_arm_near_steps.test";

/**
 * A continued hinged fit moves its swivel at most one sweep step either way of
 * its seed for each of the seed's `steps`, a rate of one step a frame, and one
 * step where `steps` is absent.
 *
 * Scenarios, on two one-metre segments reaching a target inside their span, with
 * a score least at a swivel of 10 degrees and rising either way of it:
 *
 * 1. The cold fit finds the score's least swivel, 10 degrees.
 * 2. A seed at 0 degrees with no `steps` moves one step toward it, to 1 degree;
 *    with `steps` 1 the fit equals the one without, to the bit.
 * 3. With `steps` 4 the seed moves four steps, to 4 degrees, and with `steps` 20,
 *    a bracket wider than the distance, it reaches 10 degrees.
 * 4. A seed at 20 degrees with `steps` 4 moves four steps the other way, to 16
 *    degrees.
 */
export function test_engine_kinematics_hinged_arm_near_steps(): void {
  verify();
}
