import { test_motions_authoring_frame_wall as verify } from "../../../../../packages/motions/src/internal/reference-frames/test_motions_authoring_frame_wall.test";

/**
 * Keep the toe's coordinate along a stock wall's actual face.
 *
 * Scenarios:
 * 1. A wall faces back toward an elevated approach. The face point uses the
 *    displayed left toe's width coordinate, the along offset and sill height.
 * 2. Points above and beside the finite wall are refused.
 *
 */
export function test_motions_authoring_frame_wall(): Promise<void> {
  return verify();
}
