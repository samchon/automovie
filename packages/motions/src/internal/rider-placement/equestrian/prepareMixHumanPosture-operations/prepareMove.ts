import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * A point between two, by weight.
 */
export function prepareMove(
  a: IAutoMovieVector3,
  b: IAutoMovieVector3,
): (weight: number) => IAutoMovieVector3 {
  const apart: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(b, a);
  return (weight: number): IAutoMovieVector3 =>
    AutoMovieEngineVector3.add(a, AutoMovieEngineVector3.scale(apart, weight));
}
