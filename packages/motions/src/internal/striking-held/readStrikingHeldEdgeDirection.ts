import { AutoMovieCoreVector3 } from "@automovie/core";
import type { IAutoMovieVector3 } from "@automovie/interface";

/** Read a unit direction across the working axis, using the supplied frame alternatives when parallel. */
export function readStrikingHeldEdgeDirection(
  axis: IAutoMovieVector3,
  direction: IAutoMovieVector3,
  fallback?: readonly IAutoMovieVector3[],
): IAutoMovieVector3 {
  for (const candidate of [
    direction,
    ...(fallback ?? [
      { x: 0, y: 1, z: 0 },
      { x: 0, y: 0, z: 1 },
    ]),
  ]) {
    const across: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
      candidate,
      AutoMovieCoreVector3.scale(
        axis,
        AutoMovieCoreVector3.dot(candidate, axis),
      ),
    );
    if (AutoMovieCoreVector3.length(across) > 1e-6)
      return AutoMovieCoreVector3.normalize(across);
  }
  return { x: 1, y: 0, z: 0 };
}
