import { test_motions_authoring_frame_carrier as verify } from "../../../../../packages/motions/src/internal/reference-frames/test_motions_authoring_frame_carrier.test";

/**
 * The frame owner reads the acting performer's root on its carrier with its
 * motion, composes offsets, places default places and refuses a prop no hand
 * holds.
 *
 * Scenarios:
 *
 * 1. A placed carrier runs a 1 m circle at 2 rad/s with a heading rate of 40
 *    degrees per second. At 0.7 action seconds the root's sample matches the
 *    exact derivatives and takes one carrier sample per query.
 * 2. An offset of the root reads as the root composed with the offset, and the
 *    same offset read relative to the root is the offset itself.
 * 3. A surface patch whose aim travels the circle uses the centered stencil.
 *    The aim prepares once and supplies the center value before its neighbors.
 * 4. The default place `ahead` is the place's own point with its outward normal as
 *    the frame's +Y.
 * 5. A held prop no hand holds at the entry is refused.
 *
 * 6. A carried shoulder key shares the upper-arm origin and chest rotation.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the carrier's circle, the offset, the timed surface, the default place and the refused held prop.
 * @evidence contracts/development/testing.md#behavioral-verification Reads the public frame owner with a placed carrier and a timed aim and counts their callbacks across samples.
 * @evidence contracts/development/testing.md#independent-expectations Velocity, acceleration and angular velocity are the circle's and the heading's derivatives; the offset's composition and the place's point come from rigid-transform algebra and the place table.
 */
export function test_motions_authoring_frame_carrier(): Promise<void> {
  return verify();
}
