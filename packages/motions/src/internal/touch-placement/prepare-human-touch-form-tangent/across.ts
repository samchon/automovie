import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * A vector's part across a unit normal.
 */
export function across(
  v: IAutoMovieVector3,
  n: IAutoMovieVector3,
): IAutoMovieVector3 {
  return AutoMovieEngineVector3.subtract(
    v,
    AutoMovieEngineVector3.scale(n, AutoMovieEngineVector3.dot(v, n)),
  );
}
