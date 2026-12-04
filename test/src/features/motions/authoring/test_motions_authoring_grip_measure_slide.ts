import { test_motions_authoring_grip_measure_slide as verify } from "../../../../../packages/motions/src/authoring/test_motions_authoring_grip_measure_slide.test";

/**
 * Measure a staged slider's remaining signed and unsigned travel.
 *
 * Scenarios:
 *
 * 1. A reversible follower reads 100 mm at the occurrence offset. Its slider
 *    is 50 mm from rest and 70 mm from the forward stop.
 * 2. A slider at the forward stop has zero remaining travel.
 * 3. A slider without visible parts or with two inputs for one joint is refused.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the coupled state, action offset, end stop and refusal cases.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the public measurement with only a staged prop and film offset.
 * @evidence contracts/development/testing.md#independent-expectations Derives the current coordinate by dividing the follower's 0.10 m by its two-to-one ratio, then subtracts it from each endpoint.
 */
export function test_motions_authoring_grip_measure_slide(): void {
  verify();
}
