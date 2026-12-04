import { test_motions_authoring_frame_beyond as verify } from "../../../../../packages/motions/src/internal/reference-frames/test_motions_authoring_frame_beyond.test";

/**
 * Read a heel beyond a low wall and across a gap onto an elevated deck.
 *
 * Scenarios:
 * 1. The stock wall's far collider extent determines the default floor
 *    landing. A rotated approach measures along its own heading.
 * 2. Across a gap, the stock landing deck sets the height and near edge.
 *    Exact foot room is admitted. A larger clearance and an absent deck fail.
 *
 */
export function test_motions_authoring_frame_beyond(): Promise<void> {
  return verify();
}
