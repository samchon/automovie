import { test_motions_compose_hand_shape as verify } from "../../../../../packages/motions/src/internal/hand-kinematics/test_motions_compose_hand_shape.test";

/**
 * `AutoMovieMotionHumanHand` shapes a hand's segments between the flexion the
 * posture holds (the relaxed cascade where it holds none) and an asked shape,
 * `r + (a + c − r) w` for the fingers under a curl `c` and with no curl for the
 * thumb.
 *
 * Scenarios, the left hand formed into a fist:
 *
 * 1. At weight 1 each segment is the fist's, at weight 0 the relaxed cascade's,
 *    and the prepared reader agrees.
 * 2. At a half weight under a 10-degree curl the index base is halfway to the
 *    fist's plus 10 and the thumb's base halfway to the fist's.
 * 3. The primitive writes the hand's channel only, from the posture's own 30
 *    degrees at the index base, its weight clamped into [0, 1].
 * 4. Formed on a clock, the fist is reached at the rise's end and released at the
 *    fall's end, the primitive's window its rise's start to its fall's end.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names zero, half and full weights, curl ownership, a posture-held finger and formation over the clock's rise and fall.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the direct and prepared finger writers and samples the hand primitive on fixed posture and clock inputs.
 * @evidence contracts/development/testing.md#independent-expectations At half weight, the index starts at its supplied flexion and moves halfway to the target plus 10 degrees. The thumb halfway value omits curl. The posture's 30-degree joint sets its own interpolation start and final release.
 */
export function test_motions_compose_hand_shape(): void {
  verify();
}
