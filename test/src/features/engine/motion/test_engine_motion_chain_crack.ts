import { test_engine_motion_chain_crack as verify } from "../../../../../packages/engine/src/motion/test_engine_motion_chain_crack.test";

/**
 * Pin the finite cord's propagation clock, profile, material rates and cues.
 *
 * Scenarios:
 *
 * 1. A linearly tapered radius integrates to a known midpoint and tip time.
 * 2. The published loop holds the root, preserves arc length and carries the
 *    incoming material rate into the visual crack cue.
 * 3. A uniform cord propagates at a constant speed and out-of-order reads
 *    preserve the two held end poses.
 * 4. Nonpositive geometry, an increasing taper and an invalid release refuse
 *    at their owning inputs.
 */
export function test_engine_motion_chain_crack(): void {
  verify();
}
