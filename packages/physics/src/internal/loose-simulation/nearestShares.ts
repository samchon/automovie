import { AutoMovieGeometrySegmentGeometryOperations } from "@automovie/geometry";

/**
 * Find where two straight pieces are nearest to each other.
 *
 * @param places Three numbers for each point.
 * @param from Number of the point at the begin of the first piece.
 * @param to That at its end.
 * @param begin That at the begin of the second piece.
 * @param end That at its end.
 * @param shares Receives the shares of both pieces at which the two places lie.
 * @returns The square of the distance, or `Infinity` where a piece has no length. The shares still tell the nearest
 *   places there, and the ends of such a piece count as points.
 * @reference Ericson, Real-Time Collision Detection, 2005, section 5.1.9: closest points of
 *   two segments.
 */
export function nearestShares(
  places: Float64Array,
  from: number,
  to: number,
  begin: number,
  end: number,
  shares: Float64Array,
): number {
  return AutoMovieGeometrySegmentGeometryOperations.closestPackedSegments(
    places, 3 * from, 3 * to, places, 3 * begin, 3 * end, shares, "edges",
  );
}
