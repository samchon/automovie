import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * The path's length along its straight segments, metres.
 * Parameter points: The via points.
 * Returns: The summed chord length.
 */
export function humanTracePathLength(
  points: readonly IAutoMovieVector3[],
): number {
  let sum: number = 0;
  for (let k: number = 1; k < points.length; ++k) {
    const a: IAutoMovieVector3 = points[k - 1]!;
    const b: IAutoMovieVector3 = points[k]!;
    sum += Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
  }
  return sum;
}
