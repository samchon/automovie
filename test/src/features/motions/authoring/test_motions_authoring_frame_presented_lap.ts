import { test_motions_authoring_frame_presented_lap as verify } from "../../../../../packages/motions/src/internal/reference-frames/test_motions_authoring_frame_presented_lap.test";

/**
 * Read a carried forearm place and a displayed partner's lap.
 *
 * Scenarios:
 * 1. The presented forearm sits in front of the waist and follows the root.
 * 2. One sparse partner observation supplies the thigh sites and heading
 *    at each of three action seconds, with the requested reaction delay.
 * 3. The lowest segment face uses one displayed link for all four normals.
 */
export function test_motions_authoring_frame_presented_lap(): Promise<void> {
  return verify();
}
