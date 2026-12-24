/**
 * Find where two straight pieces are nearest to each other, as the shares of both at which the two
 * places lie.
 *
 * @param a Begin of the first piece.
 * @param b Its end.
 * @param c Begin of the second piece.
 * @param d Its end.
 * @reference Ericson, Real-Time Collision Detection, 2005, section 5.1.9: closest points of
 *   two segments.
 */
export function shareNearest(
  a: IPlace,
  b: IPlace,
  c: IPlace,
  d: IPlace,
): readonly [number, number] {
  function apart(from: IPlace, to: IPlace): IPlace {
    return [to[0] - from[0], to[1] - from[1], to[2] - from[2]];
  }
  function dot(u: IPlace, v: IPlace): number {
    return u[0] * v[0] + u[1] * v[1] + u[2] * v[2];
  }
  const [p, q, r]: readonly IPlace[] = [apart(a, b), apart(c, d), apart(c, a)];
  const [long, wide, slant, first, second]: readonly number[] = [
    dot(p, p),
    dot(q, q),
    dot(p, q),
    dot(p, r),
    dot(q, r),
  ];
  const flat: number = long * wide - slant * slant;
  let s: number = flat > 0
    ? Math.min(1, Math.max(0, (slant * second - first * wide) / flat))
    : 0;
  let t: number = (slant * s + second) / wide;
  if (t < 0 || t > 1) {
    t = t < 0 ? 0 : 1;
    s = Math.min(1, Math.max(0, (t * slant - first) / long));
  }
  return [s, t];
}

/** A place in the world, metres. */
type IPlace = readonly [number, number, number];
