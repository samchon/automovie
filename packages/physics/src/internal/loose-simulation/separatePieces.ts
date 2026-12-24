/** A place in the world, metres. */
type IPlace = readonly [number, number, number];

/**
 * Find the least distance between two straight pieces.
 *
 * @param a Begin of the first piece.
 * @param b Its end.
 * @param c Begin of the second piece.
 * @param d Its end.
 * @reference Ericson, Real-Time Collision Detection, 2005, section 5.1.9: closest points of
 *   two segments.
 */
export function separatePieces(a: IPlace, b: IPlace, c: IPlace, d: IPlace): number {
  function apart(from: IPlace, to: IPlace): IPlace {
    return [to[0] - from[0], to[1] - from[1], to[2] - from[2]];
  }
  function dot(u: IPlace, v: IPlace): number {
    return u[0] * v[0] + u[1] * v[1] + u[2] * v[2];
  }
  const [p, q, r]: readonly IPlace[] = [apart(a, b), apart(c, d), apart(c, a)];
  const [long, wide, slant, first, second]: readonly number[] = [dot(p, p), dot(q, q), dot(p, q), dot(p, r), dot(q, r)];
  const flat: number = long * wide - slant * slant;
  let s: number = flat > 0 ? Math.min(1, Math.max(0, (slant * second - first * wide) / flat)) : 0;
  let t: number = (slant * s + second) / wide;
  if (t < 0 || t > 1) {
    t = t < 0 ? 0 : 1;
    s = Math.min(1, Math.max(0, (t * slant - first) / long));
  }
  const way: IPlace = [r[0] + s * p[0] - t * q[0], r[1] + s * p[1] - t * q[1], r[2] + s * p[2] - t * q[2]];
  return Math.sqrt(dot(way, way));
}
