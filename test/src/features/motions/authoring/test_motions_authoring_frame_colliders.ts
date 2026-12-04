import { test_motions_authoring_frame_colliders as verify } from "../../../../../packages/motions/src/internal/reference-frames/test_motions_authoring_frame_colliders.test";

/**
 * The frame scope places a performer's body colliders as closure solids where
 * its frame readers place the body: the acting performer on its posture so
 * far, another performer on their displayed pose a reaction delay earlier.
 *
 * Scenarios:
 *
 * 1. The acting performer's solids on a raised-arm posture so far are its
 *    placed collider shapes on that posture, each on its segment's frame,
 *    and leaving out the right hand and forearm drops exactly their shapes.
 * 2. A partner walking at 0.8 m/s, read at 1.0 s with a 0.2 s delay, is
 *    placed as their pose shows them at 0.8 s.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the acting performer's posture so far, the bones left out and the partner's delay.
 * @evidence contracts/development/testing.md#behavioral-verification Reads the scope's colliders on stated postures and compares them with the body's own collider placement.
 * @evidence contracts/development/testing.md#independent-expectations The expected solids are the placement's shapes on its segment frames at the stated posture and the delayed second.
 */
export function test_motions_authoring_frame_colliders(): Promise<void> {
  return verify();
}
