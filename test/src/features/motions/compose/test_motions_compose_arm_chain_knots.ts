import { test_motions_compose_arm_chain_knots as verify } from "../../../../../packages/motions/src/internal/arm-trajectory/test_motions_compose_arm_chain_knots.test";

/**
 * A knot makes an arm trajectory meet a sharp goal exactly between two frames.
 *
 * Scenarios:
 *
 * 1. A wrist goal dips 40 mm in a 40 ms V whose bottom, at 0.05 s, lies between
 *    the frames at 1/30 and 2/30 s. Without a knot the blended trajectory stays
 *    short of the bottom by millimetres.
 * 2. With the bottom as a knot the wrist reaches it, and the frames before the
 *    knot read the same as without it.
 */
export function test_motions_compose_arm_chain_knots(): Promise<void> {
  return verify();
}
