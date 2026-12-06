import { AutoMovieEngineVector3 } from "@automovie/engine";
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
    const across: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      candidate,
      AutoMovieEngineVector3.scale(
        axis,
        AutoMovieEngineVector3.dot(candidate, axis),
      ),
    );
    if (AutoMovieEngineVector3.length(across) > 1e-6)
      return AutoMovieEngineVector3.normalize(across);
  }
  return { x: 1, y: 0, z: 0 };
}
