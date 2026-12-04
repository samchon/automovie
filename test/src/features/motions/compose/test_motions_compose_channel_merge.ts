import { test_motions_compose_channel_merge as verify } from "../../../../../packages/motions/src/internal/action-channels/test_motions_compose_channel_merge.test";

/**
 * `motionHumanChannel.merge` lays an overlay over its base action: the
 * channels the overlay claims, and only those, are taken from the overlay's
 * posture, every other field kept as the base has it. So an arm overlay over a
 * walk or a carry takes the arm and keeps the root, the trunk and both legs,
 * the planted foot's goal among them: the base's support is untouched. A joint
 * the overlay's posture no longer sets on a claimed channel is cleared; a digit
 * claim takes that digit alone; `trunkTurn` covers the spine and chest but not
 * the shoulders.
 *
 * Scenarios, a walk with its left foot planted under a wave's posture:
 *
 * 1. A one-hand wave (`rightArm`, `rightHand`) takes the right arm's joints, the
 *    right index and the right arm's goal; the root, heading, pitch, spine,
 *    both legs' joints, the planted left leg's goal and the left arm are the
 *    walk's.
 * 2. The right forearm, which the wave does not set, is cleared.
 * 3. A two-hand clap (`leftArm`, `rightArm`) takes both arms and still keeps every
 *    leg joint and goal.
 * 4. A claim of the right index alone takes that digit's joint and no arm.
 * 5. `trunkTurn` covers the spine, not a shoulder; a hand's channel covers its
 *    fingers.
 * 6. A prepared merge copies its claims and retains their ownership across reverse
 *    input order, including a previously unobserved owned joint.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Describes unilateral and bilateral overlay ownership, cleared owned values, a single digit, and prepared reads after claim changes.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the direct and prepared channel merge owners on distinct base and overlay postures and checks field identities across a reversed sample order.
 * @evidence contracts/development/testing.md#independent-expectations Authored references identify which source owns each joint or limb. The absent wave forearm clears that owned slot, while the base's planted foot, root and unclaimed arm keep their original values.
 */
export function test_motions_compose_channel_merge(): void {
  verify();
}
