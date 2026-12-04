import { test_motions_authoring_frame_doorway as verify } from "../../../../../packages/motions/src/internal/reference-frames/test_motions_authoring_frame_doorway.test";

/**
 * Read the stock door aperture on each side of a staged wall.
 *
 * Scenarios:
 * 1. The sill's height and clear dimensions come from the door. An approach
 *    from each side swaps the sill frames and reverses their heading.
 * 2. Missing obstacles, unknown ids and ambiguous names return typed failures.
 *
 */
export function test_motions_authoring_frame_doorway(): Promise<void> {
  return verify();
}
