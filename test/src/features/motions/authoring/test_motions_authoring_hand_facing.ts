import { test_motions_authoring_hand_facing as verify } from "../../../../../packages/motions/src/authoring/test_motions_authoring_hand_facing.test";

/**
 * `AutoMovieMotionHumanHand.facing` turns the hand's rest fingers and palm
 * onto the named directions, mirrored between the hands by `out`.
 *
 * Scenarios:
 *
 * 1. Fingers `forward`, palm `down`: each hand's rest fingers (left +X, right
 *    −X) turn onto +Z and its rest palm (−Y) stays −Y.
 * 2. Fingers `out`, palm `forward`: the right hand's fingers stay −X and its
 *    palm turns onto +Z; the left hand's fingers stay +X, its palm onto +Z.
 * 3. A palm named roughly across the fingers (a share of the way from
 *    `forward` to `down` against fingers `forward`) gives the rotation of the
 *    palm squared against the fingers.
 * 4. Fingers `up` with palm `down` refuses on `facing`.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names each facing, the mirror by `out`, the squaring of the palm and the refusal.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the public owner and turns the documented rest directions by its rotation.
 * @evidence contracts/development/testing.md#independent-expectations The rest fingers point ±X and the palms −Y; a rotation onto named axes maps them onto those unit axes exactly, and `out` is −X for the right hand and +X for the left.
 */
export function test_motions_authoring_hand_facing(): void {
  verify();
}
