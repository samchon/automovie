import { test_motions_authoring_frame_binding as verify } from "../../../../../packages/motions/src/internal/reference-frames/test_motions_authoring_frame_binding.test";

/**
 * Read the stock board's paired sites and query its chosen biting edge.
 *
 * Scenarios:
 * 1. A moving rolled board's pads follow its placement and the staggered
 *    ankles select a distinct pad for each foot.
 * 2. The low edge is on the snow, the high one is clear and the height
 *    tolerance distinguishes a nearby and a distant snow plane.
 * 3. A missing board or binding site returns its typed failure.
 */
export function test_motions_authoring_frame_binding(): Promise<void> {
  return verify();
}
