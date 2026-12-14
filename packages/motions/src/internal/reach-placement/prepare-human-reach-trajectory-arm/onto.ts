import {
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * The least turn that takes one unit direction onto another; half a turn
 * about the given perpendicular when they are opposed.
 */
export function onto(
  from: IAutoMovieVector3,
  to: IAutoMovieVector3,
  perpendicular: IAutoMovieVector3,
): IAutoMovieQuaternion {
  const cross: IAutoMovieVector3 = AutoMovieCoreVector3.cross(from, to);
  const sine: number = AutoMovieCoreVector3.length(cross);
  const cosine: number = AutoMovieCoreVector3.dot(from, to);
  if (sine <= 1e-12)
    return cosine > 0
      ? AutoMovieCoreQuaternion.identity()
      : AutoMovieCoreQuaternion.prepareAxisAngle(perpendicular)(180);
  return AutoMovieCoreQuaternion.prepareAxisAngle(
    AutoMovieCoreVector3.scale(cross, 1 / sine),
  )((Math.atan2(sine, cosine) * 180) / Math.PI);
}
