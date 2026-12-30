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
  const a = 3 * from;
  const b = 3 * to;
  const c = 3 * begin;
  const d = 3 * end;
  let distance = AutoMovieGeometrySegmentGeometryOperations.closestPackedSegments(
    places, a, b, places, c, d, shares,
  );
  if (!Number.isFinite(distance) ||
      (distance === 0 && shares[0] === 0 && shares[1] === 0 &&
        (places[a] !== places[c] || places[a + 1] !== places[c + 1] || places[a + 2] !== places[c + 2]))) {
    // An overflowing square or a vanished span needs the scaled static query.
    const { prepareClosestSegment, solveClosestSegmentParameters } =
      AutoMovieGeometrySegmentGeometryOperations;
    const point = (at: number) => ({
      x: places[at]!, y: places[at + 1]!, z: places[at + 2]!,
    });
    const pair = solveClosestSegmentParameters(
      prepareClosestSegment(point(a), point(b)),
      prepareClosestSegment(point(c), point(d)),
    );
    const s = pair?.s ?? 0, t = pair?.t ?? 0;
    shares[0] = s;
    shares[1] = t;
    const component = (axis: number): number =>
      places[a + axis]! - places[c + axis]! +
      s * (places[b + axis]! - places[a + axis]!) -
      t * (places[d + axis]! - places[c + axis]!);
    const x = component(0), y = component(1), z = component(2);
    distance = x * x + y * y + z * z;
  }
  // The static query still supplies the shares for a folded piece. Mesh
  // contact assigns that piece to the point/face pass until it opens.
  if (
    (places[a] === places[b] && places[a + 1] === places[b + 1] && places[a + 2] === places[b + 2]) ||
    (places[c] === places[d] && places[c + 1] === places[d + 1] && places[c + 2] === places[d + 2])
  ) return Infinity;
  return distance;
}
