import { AutoMovieCoreVector3 } from "@automovie/core";
import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * The unit part of `v` square to the unit `axis`, or null where none is left.
 */
export function HumanMountPushSquare(
  v: IAutoMovieVector3,
  axis: IAutoMovieVector3,
): IAutoMovieVector3 | null {
  const across: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
    v,
    AutoMovieCoreVector3.scale(axis, AutoMovieCoreVector3.dot(axis, v)),
  );
  return AutoMovieCoreVector3.length(across) < 1e-9
    ? null
    : AutoMovieCoreVector3.normalize(across);
}
