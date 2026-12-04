import { test_engine_kinematics_digit_mixed_jacobian as verify } from "../../../../../packages/engine/src/kinematics/test_engine_kinematics_digit_mixed_jacobian.test";

/**
 * Digit descent completes missing analytic columns at the same pose.
 *
 * Scenarios:
 * 1. Supply one derivative of two sine residuals and start the other
 *    coordinate at its lower bound. Check the primary rows and probe count.
 * 2. Omit the derivatives and compare both solutions to the known angles
 *    and to each other within one joint resolution.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the mixed and numerical paths, the active bound and the coordinate resolution.
 * @evidence contracts/development/testing.md#behavioral-verification Calls public digit descent with one analytic column and with no derivative, and observes the Jacobians through the tolerance callback.
 * @evidence contracts/development/testing.md#independent-expectations Sine on each interval is strictly increasing and has derivative cosine times radians per degree. The two roots also make the secondary linear difference zero.
 */
export function test_engine_kinematics_digit_mixed_jacobian(): void {
  verify();
}
