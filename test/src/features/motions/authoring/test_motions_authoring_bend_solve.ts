import { test_motions_authoring_bend_solve as verify } from "../../../../../packages/motions/src/internal/bend-search/test_motions_authoring_bend_solve.test";

/**
 * Bend places the elbow on the requested wrist circle and preserves ROM,
 * fallback and refusal at the wrist read.
 *
 * Scenarios:
 *
 * 1. The live least-strain solve keeps the segment lengths for a wrist
 *    below and forward of the shoulder. Translating the posture and wrist
 *    translates the elbow. Mirroring the wrist and arm mirrors the elbow.
 * 2. The level and forearm-level objectives keep the lengths and move the
 *    elbow toward the relevant endpoint's height.
 * 3. A wrist that needs one degree beyond elbow flexion ROM lies within
 *    geometric reach. Binding its posture succeeds. Reading the wrist
 *    refuses on the elbow or takes the caller's fallback.
 * 4. Fixed keys fit eagerly with the same mirrored hints and ROM behavior.
 *    Repeated, reversed and shuffled reads never read the wrist inputs again.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the limb geometry, transformations, level objectives and ROM refusal.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the public Bend readers on a stored arm, a mirrored arm, and a wrist just beyond its flexion range.
 * @evidence contracts/development/testing.md#independent-expectations Canonical rest distances define the limb lengths, reflection and translation determine the related elbow points, and the law of cosines determines the wrist distance for the out-of-range flexion.
 */
export function test_motions_authoring_bend_solve(): Promise<void> {
  return verify();
}
