import { AutoMovieCoreVector3 } from "@automovie/core";
import type { IAutoMovieVector3 } from "@automovie/interface";

/** A path's length along the straight segments between its via points, metres. */
export function humanTracePathLength(
  points: readonly IAutoMovieVector3[],
): number {
  let sum: number = 0;
  for (let k: number = 1; k < points.length; ++k)
    sum += AutoMovieCoreVector3.distance(points[k - 1]!, points[k]!);
  return sum;
}
