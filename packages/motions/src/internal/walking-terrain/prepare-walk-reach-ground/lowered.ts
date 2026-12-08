import type { IAutoMovieVector3 } from "@automovie/interface";

import type { ISide } from "./ISide";

/**
 * A leg's hip joint under a lowering, world metres.
 */
export function lowered(
  { joint }: ISide,
  drop: number,
): IAutoMovieVector3 {
  return { x: joint.x, y: joint.y - drop, z: joint.z };
}
