import { AutoMovieCoreVector3 } from "@automovie/core";
import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * A point between two, by weight.
 */
export function prepareMove(
  a: IAutoMovieVector3,
  b: IAutoMovieVector3,
): (weight: number) => IAutoMovieVector3 {
  const apart: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(b, a);
  return (weight: number): IAutoMovieVector3 =>
    AutoMovieCoreVector3.add(a, AutoMovieCoreVector3.scale(apart, weight));
}
