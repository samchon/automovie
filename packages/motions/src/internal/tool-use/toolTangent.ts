import { AutoMovieCoreVector3 } from "@automovie/core";
import type { IAutoMovieVector3 } from "@automovie/interface";

/** A tangent closest to a requested direction, with another axis at a pole. */
export function toolTangent(
  direction: IAutoMovieVector3,
  normal: IAutoMovieVector3,
  guide: IAutoMovieVector3,
): IAutoMovieVector3 {
  const rejected: IAutoMovieVector3 = AutoMovieCoreVector3.addScaled(
    direction,
    normal,
    -AutoMovieCoreVector3.dot(direction, normal),
  );
  if (AutoMovieCoreVector3.length(rejected) > Number.EPSILON)
    return AutoMovieCoreVector3.normalize(rejected);
  return AutoMovieCoreVector3.normalize(
    AutoMovieCoreVector3.addScaled(
      guide,
      normal,
      -AutoMovieCoreVector3.dot(guide, normal),
    ),
  );
}
