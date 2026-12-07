import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * A vector made square to a unit axis.
 */
export function squareHumanFrameVector(
  v: IAutoMovieVector3,
  axis: IAutoMovieVector3,
): IAutoMovieVector3 {
  return AutoMovieEngineVector3.addScaled(
    v,
    axis,
    -AutoMovieEngineVector3.dot(v, axis),
  );
}
