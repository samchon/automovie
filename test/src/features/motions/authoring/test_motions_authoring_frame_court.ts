import { test_motions_authoring_frame_court as verify } from "../../../../../packages/motions/src/internal/reference-frames/test_motions_authoring_frame_court.test";

/** The ball requires custody, the edge meets the torus and the shoulder rises with the body. */
export function test_motions_authoring_frame_court(): Promise<void> {
  return verify();
}
