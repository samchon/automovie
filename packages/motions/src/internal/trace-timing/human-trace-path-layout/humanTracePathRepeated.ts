import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * The index of the first point that repeats the one before it, or -1.
 * Parameter points: The via points.
 * Returns: The index.
 */
export function humanTracePathRepeated(
  points: readonly IAutoMovieVector3[],
): number {
  for (let k: number = 1; k < points.length; ++k) {
    const a: IAutoMovieVector3 = points[k - 1]!;
    const b: IAutoMovieVector3 = points[k]!;
    if (Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) === 0) return k;
  }
  return -1;
}
