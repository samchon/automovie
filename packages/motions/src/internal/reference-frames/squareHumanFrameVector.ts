import { AutoMovieCoreVector3 } from "@automovie/core";
import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * A vector made square to a unit axis.
 */
export function squareHumanFrameVector(
  v: IAutoMovieVector3,
  axis: IAutoMovieVector3,
): IAutoMovieVector3 {
  return AutoMovieCoreVector3.addScaled(
    v,
    axis,
    -AutoMovieCoreVector3.dot(v, axis),
  );
}
