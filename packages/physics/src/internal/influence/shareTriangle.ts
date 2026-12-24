import { AutoMovieGeometryMath as Math3 } from "@automovie/geometry";

/** Share of the width below which a slab is none. Its mean would only tell rounding. */
const THIN: number = 1 / 67_108_864;

/**
 * The share of a triangle that lies below a plane, from the heights of its corners.
 *
 * A triangle that lies level goes below at once. With a width it does so while its lowest
 * corner sinks by as much: its heights then count as spread over the rest of the width above it. One
 * that spreads over the width by itself is cut exactly, and there is no jump between both.
 *
 * @param width Metres over which it goes below at least, 0 for an exact cut.
 */
export function shareTriangle(
  a: number,
  b: number,
  c: number,
  width: number,
): number {
  const [low, high]: [number, number] = [Math.min(a, b, c), Math.max(a, b, c)];
  if (low > 0) return 0;
  const rest: number = width - (high - low);
  if (rest > THIN * width) {
    if (high + rest <= 0) return 1;
    const middle: number = a + b + c - low - high;
    return Math.min(
      1,
      Math.max(
        0,
        (sumBelow(0, low, middle, high) - sumBelow(-rest, low, middle, high)) / rest,
      ),
    );
  }
  const count: number = Number(a <= 0) + Number(b <= 0) + Number(c <= 0);
  if (count === 3) return 1;
  const below: boolean = count === 1;
  // One corner stands alone on its side and cuts off a triangle like the whole one.
  const [one, p, q]: [number, number, number] = a <= 0 === below
    ? [a, b, c]
    : b <= 0 === below
      ? [b, c, a]
      : [c, a, b];
  const part: number = (one * one) / ((one - p) * (one - q));
  return below ? part : 1 - part;
}

/** Sum up the share below each level up to one, over the level in metres, for rising heights of the corners. */
function sumBelow(
  level: number,
  low: number,
  middle: number,
  high: number,
): number {
  if (level <= low) return 0;
  if (level >= high) return level - (low + middle + high) / 3;
  // Below the middle corner the cut part grows with the square, and above it the rest shrinks so.
  if (level < middle)
    return Math3.pow(level - low, 3) /
    (3 *
    (middle -
    low) *
    (high -
    low));
  return level - (low +
    middle +
    high) / 3 +
    Math3.pow(high - level, 3) / (3 *
    (high -
    low) *
    (high -
    middle));
}
