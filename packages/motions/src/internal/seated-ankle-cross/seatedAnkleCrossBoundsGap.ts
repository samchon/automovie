import type { IAutoMoviePhysicalShapeBounds } from "@automovie/interface";

/**
 * Read the gap in metres between two axis-aligned bounds.
 *
 * Touching or overlapping bounds have zero gap.
 */
export function seatedAnkleCrossBoundsGap(
  a: IAutoMoviePhysicalShapeBounds.IResult,
  b: IAutoMoviePhysicalShapeBounds.IResult,
): number {
  return Math.hypot(
    Math.max(a.min.x - b.max.x, b.min.x - a.max.x, 0),
    Math.max(a.min.y - b.max.y, b.min.y - a.max.y, 0),
    Math.max(a.min.z - b.max.z, b.min.z - a.max.z, 0),
  );
}
