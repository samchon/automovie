import { test_motions_law_human_physics as verify } from "../../../../../packages/motions/src/internal/law/test_motions_law_human_physics.test";

/**
 * Check admission, envelope and support correction for a grounded law.
 *
 * Scenarios:
 *
 * 1. Use the law's recommended bounds with an explicit 0.5 request. Refuse missing
 *    bounds, invalid weight and a positive request on an immobile part. Admit
 *    zero there.
 * 2. Sample a weight of 0.8 over 1 to 3 s with half-second ramps, then restrict it
 *    to a narrower support phase.
 * 3. Project a centre against the 0.2 m square along the chosen direction. Compare
 *    an outside correction, an inside centre and a line that misses.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The cases specify the defaulted fields, timing and support footprint.
 * @evidence contracts/development/testing.md#behavioral-verification Shift, fixed, envelope and support-offset routines receive distinct small typed fixtures.
 * @evidence contracts/development/testing.md#independent-expectations Minimum-jerk symmetry gives half weight at each ramp midpoint. The square's edge at 0.1 m gives a 0.2 m correction from x = 0.3.
 */
export function test_motions_law_human_physics(): void {
  verify();
}
