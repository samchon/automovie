import { AutoMovieCoreVector3 } from "@automovie/core";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { UP } from "../../../reference-frames/UP";

/**
 * The unsigned angle between the two vectors projected on the plane through
 * the world's up and `along`.
 */
export function between(
  arm: IAutoMovieVector3,
  hip: IAutoMovieVector3,
  along: IAutoMovieVector3,
): number {
  const a: [number, number] = [
    AutoMovieCoreVector3.dot(arm, along),
    AutoMovieCoreVector3.dot(arm, UP),
  ];
  const b: [number, number] = [
    AutoMovieCoreVector3.dot(hip, along),
    AutoMovieCoreVector3.dot(hip, UP),
  ];
  const lengths: number = Math.hypot(...a) * Math.hypot(...b);
  return lengths > 0
    ? (Math.acos(
        Math.max(-1, Math.min(1, (a[0] * b[0] + a[1] * b[1]) / lengths)),
      ) *
        180) /
        Math.PI
    : 0;
}
