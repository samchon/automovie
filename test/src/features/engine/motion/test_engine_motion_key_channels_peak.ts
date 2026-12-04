import { test_engine_motion_key_channels_peak as verify } from "../../../../../packages/engine/src/motion/test_engine_motion_key_channels_peak.test";

/**
 * Peak demand controls only aligned scalar and vector estimates.
 *
 * Scenarios:
 *
 * 1. The default reports the minimum-jerk and Hermite peaks for both kinds.
 * 2. Declining them retains bounds, scalar range checks and the rotation peak.
 * 3. Shuffled reads keep exact key sides, outside holds and fresh vector results.
 * 4. A nonrepresentable joint speed bound and an opposing tangent still refuse.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the estimates, retained proofs, playback and refusals.
 * @evidence contracts/development/testing.md#behavioral-verification Compares public aligned preparations and reads, including refusal paths with estimates declined.
 * @evidence contracts/development/testing.md#independent-expectations Minimum jerk and a quadratic Hermite span fix the scalar rates, with the vector rate scaled by its direction's norm. The joint derivative control norm exceeds the finite range even though each component fits.
 */
export function test_engine_motion_key_channels_peak(): void {
  verify();
}
