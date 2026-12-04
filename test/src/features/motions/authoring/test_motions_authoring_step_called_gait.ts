import { test_motions_authoring_step_called_gait as verify } from "../../../../../packages/motions/src/internal/locomotion/test_motions_authoring_step_called_gait.test";

/**
 * A called march keeps its drill count across independent take seeds.
 *
 * Scenarios:
 *
 * 1. The US Army quick-time march follows the prescribed 120 steps a minute: each
 *    pair of consecutive heel strikes is separated by half a second.
 * 2. Another seed leaves the strike times, total duration and destination
 *    unchanged. The equal-seed replay gives the same result under shuffled root
 *    reads.
 */
export function test_motions_authoring_step_called_gait(): Promise<void> {
  return verify();
}
