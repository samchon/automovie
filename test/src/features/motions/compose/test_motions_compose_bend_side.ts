import { test_motions_compose_bend_side as verify } from "../../../../../packages/motions/src/internal/bend-strain/test_motions_compose_bend_side.test";

/**
 * `motionHumanBendSide` ranks elbow candidates by the side of the
 * shoulder-to-wrist line the bend hint lies on: a candidate within one degree
 * of the hint's radial direction (`1 − cos` at most `1 − cos 1°`) keeps its
 * overshoot and adds that discrepancy to its strain; one outside the band
 * scores an overshoot of `1e9 (1 + side)`; a candidate or hint on the line
 * reads no discrepancy. `prepare` ranks the same.
 *
 * Scenarios, the shoulder at the origin, the wrist at (0, 0, 1), the hint at
 * (0, 0.3, 0.5):
 *
 * 1. A candidate straight above the line: overshoot 0.25, deviation 0.5.
 * 2. A candidate turned half a degree about the line: deviation 0.5 + (1 − cos
 *    ½°).
 * 3. A candidate to the side (+X): overshoot 1e9 × 2.
 * 4. A candidate on the line, and a hint on the line: deviation 0.5.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Distinguishes aligned, half-degree, out-of-band and on-line radial directions for both prepared and direct grading.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the direct and prepared bend-side rankers on exact positions around a unit shoulder-to-wrist axis, then reads overshoot and deviation.
 * @evidence contracts/development/testing.md#independent-expectations With identical projected directions the discrepancy is zero. A half degree adds 1 minus cos of that angle, and orthogonal rays give 1 and therefore the 2e9 penalty.
 */
export function test_motions_compose_bend_side(): void {
  verify();
}
