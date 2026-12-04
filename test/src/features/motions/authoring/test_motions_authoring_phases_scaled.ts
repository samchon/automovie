import { test_motions_authoring_phases_scaled as verify } from "../../../../../packages/motions/src/authoring/test_motions_authoring_phases_scaled.test";

/**
 * Prepare body-scaled reach and sequence durations in action seconds.
 *
 * Scenarios:
 * 1. Reference hip height keeps 0.75 s. Four times that height doubles the
 *    approach and its default release. A scaled explicit release uses stature.
 * 2. A pace of two halves a moving hip-scaled phase and a still stature-scaled
 *    hold. The fixed leg-scaled phase uses the sum of thigh and shank.
 * 3. A zero duration keeps its boundary even at the smallest positive reference.
 * 4. A negative duration and a nonpositive reference refuse on their own fields.
 */
export function test_motions_authoring_phases_scaled(): Promise<void> {
  return verify();
}
