import { AutoMovieCoreVector3 } from "@automovie/core";
import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * A vector's part across a unit normal.
 */
export function across(
  v: IAutoMovieVector3,
  n: IAutoMovieVector3,
): IAutoMovieVector3 {
  return AutoMovieCoreVector3.subtract(
    v,
    AutoMovieCoreVector3.scale(n, AutoMovieCoreVector3.dot(v, n)),
  );
}
