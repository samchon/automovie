import type { IAutoMovieVector3 } from "@automovie/interface";

import { HUMAN_FOOT_BEARING } from "../../posture/internal/HUMAN_FOOT_BEARING";

/**
 * Check whether the contact's world height is within the bearing threshold.
 *
 * An unnamed floor target has height zero.
 */
export function supportContactOnFloor(
  aimed: IAutoMovieVector3 | null,
): boolean {
  return (aimed ?? { x: 0, y: 0, z: 0 }).y <= HUMAN_FOOT_BEARING;
}
