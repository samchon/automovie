import { test_motions_authoring_reach_thread_opening as verify } from "../../../../../packages/motions/src/authoring/test_motions_authoring_reach_thread_opening.test";

/**
 * Measure the material boundary at each supplied threading key.
 *
 * Scenarios:
 * 1. Read two differently sized, posed rectangular rims in reverse order.
 *    An uneven edge subdivision leaves the outline centre unchanged.
 * 2. Reversing the material order reverses only the winding normal.
 * 3. A collapsed, folded or self-crossing cycle has no usable opening.
 *
 * @evidence contracts/development/testing.md#behavioral-verification Pass each posed material cycle through the public reach measurement.
 * @evidence contracts/development/testing.md#independent-expectations Opposite rectangle corners determine their centres and the shorter side's half-width gives the clearance.
 */
export function test_motions_authoring_reach_thread_opening(): void {
  verify();
}
