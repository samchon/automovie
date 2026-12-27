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
  const [a, b, c, d]: readonly number[] = [
    3 * from,
    3 * to,
    3 * begin,
    3 * end,
  ];
  const px: number = places[b] - places[a];
  const py: number = places[b + 1] - places[a + 1];
  const pz: number = places[b + 2] - places[a + 2];
  const qx: number = places[d] - places[c];
  const qy: number = places[d + 1] - places[c + 1];
  const qz: number = places[d + 2] - places[c + 2];
  const rx: number = places[a] - places[c];
  const ry: number = places[a + 1] - places[c + 1];
  const rz: number = places[a + 2] - places[c + 2];
  const long: number = px * px + py * py + pz * pz;
  const wide: number = qx * qx + qy * qy + qz * qz;
  const slant: number = px * qx + py * qy + pz * qz;
  const first: number = px * rx + py * ry + pz * rz;
  const second: number = qx * rx + qy * ry + qz * rz;
  if (long === 0 || wide === 0) {
    shares[0] = long === 0 ? 0 : Math.min(1, Math.max(0, -first / long));
    shares[1] = wide === 0 ? 0 : Math.min(1, Math.max(0, second / wide));
    return Infinity;
  }
  const flat: number = long * wide - slant * slant;
  let s: number = flat > 0
    ? Math.min(1, Math.max(0, (slant * second - first * wide) / flat))
    : 0;
  let t: number = (slant * s + second) / wide;
  if (t < 0 || t > 1) {
    t = t < 0 ? 0 : 1;
    s = Math.min(1, Math.max(0, (t * slant - first) / long));
  }
  shares[0] = s;
  shares[1] = t;
  const x: number = rx + s * px - t * qx;
  const y: number = ry + s * py - t * qy;
  const z: number = rz + s * pz - t * qz;
  return x * x + y * y + z * z;
}
