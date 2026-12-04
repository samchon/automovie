import { test_motions_authoring_frame_worn as verify } from "../../../../../packages/motions/src/internal/reference-frames/test_motions_authoring_frame_worn.test";

/**
 * The frame owner reads a point of a worn prop on the wearing bone, through
 * the prop's wear offset and the site's frame on the prop, and refuses a prop
 * nobody wears or a site the prop cannot place.
 *
 * Scenarios:
 *
 * 1. A glove worn on the right hand, read at its pocket, is the hand's posed
 *    frame composed with the wear offset and the pocket's frame on the glove,
 *    at rest and with the arm raised: the frame follows the hand.
 * 2. Without a site the frame is the hand's composed with the wear offset.
 * 3. A shield worn on a partner's left forearm is read on the partner's pose.
 * 4. A glove a hand holds at the second, or one nobody wears, is refused on
 *    `target.prop` as `participant`; a site its reader cannot place is refused
 *    on `target.site` as `affordance`.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the site, the origin, the partner's prop and the refusals.
 * @evidence contracts/development/testing.md#behavioral-verification Reads the public frame owner on contexts whose prop readers state a worn glove or shield.
 * @evidence contracts/development/testing.md#independent-expectations Each expected frame is the wearing bone's posed frame composed with the stated offsets by rigid-transform algebra.
 */
export function test_motions_authoring_frame_worn(): Promise<void> {
  return verify();
}
