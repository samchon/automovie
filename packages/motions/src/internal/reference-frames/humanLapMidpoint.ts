import { AutoMovieCoreVector3 } from "@automovie/core";
import type { IAutoMovieVector3 } from "@automovie/interface";

/** The point halfway between two world positions. */
export function humanLapMidpoint(
  a: IAutoMovieVector3,
  b: IAutoMovieVector3,
): IAutoMovieVector3 {
  return AutoMovieCoreVector3.prepareLerp(a, b)(0.5);
}
