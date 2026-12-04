import { test_motions_authoring_frame_prop_geometry as verify } from "../../../../../packages/motions/src/internal/reference-frames/test_motions_authoring_frame_prop_geometry.test";

/**
 * Observe stock contact geometry and read an articulation in its own unit.
 *
 * Scenarios:
 * 1. A deck top accepts the centre and boundary within the film height bound.
 *    A low point, an outside point and a vertical surface fail.
 * 2. The door hinge uses the angular film refinement at each film second.
 * 3. A stock hoop's opening supplies a moving ring's radius and orientation.
 */
export function test_motions_authoring_frame_prop_geometry(): Promise<void> {
  return verify();
}
