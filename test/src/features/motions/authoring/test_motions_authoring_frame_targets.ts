import { test_motions_authoring_frame_targets as verify } from "../../../../../packages/motions/src/internal/reference-frames/test_motions_authoring_frame_targets.test";

/**
 * Read nested target position, aim and turn in one action clock.
 *
 * Scenarios:
 * 1. Moving A and B interpolate at three seconds in each axes choice.
 * 2. A nested turn follows the same target, and a moving aim reports its rate.
 * 3. An out-of-range share, coincident aim and parallel roll name their axes.
 */
export function test_motions_authoring_frame_targets(): Promise<void> {
  return verify();
}
