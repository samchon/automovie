import type { ILoosePass } from "./ILoosePass";

/**
 * Tell what a push on a place that goes with a frame of a rule is for one of its carriers.
 *
 * The force acts on each carrier by its share. The moment about the origin of the frame does the work that the
 * frame does with it as it turns, so with the turning speed `K v` of the frame a carrier gets `K' m`. Where the
 * frame turns as the carrier does, this is the moment itself.
 *
 * @param pass The way to that carrier.
 * @param push Six numbers in world axes: a force and a moment, or the way and the turn on which they work.
 * @returns The same at the place where the push meets that carrier, for each share of it.
 */
export function passPush(
  { turns, arm: [x, y, z], lever: [p, q, r] }: ILoosePass,
  push: readonly number[],
): readonly [number, number, number, number, number, number] {
  const [a, b, c, d, e, f]: readonly number[] = push;
  const [k, l, m]: readonly [number, number, number] = [
    y * c - z * b,
    z * a - x * c,
    x * b - y * a,
  ];
  const [u, v, w, i, j, n]: readonly number[] = [0, 1, 2, 3, 4, 5].map(
    (column) =>
      turns[column] * (d + k) + turns[6 + column] * (e + l) + turns[12 + column] * (f + m),
  );
  return [
    a + u,
    b + v,
    c + w,
    i - k - (q * w - r * v),
    j - l - (r * u - p * w),
    n - m - (p * v - q * u),
  ];
}
