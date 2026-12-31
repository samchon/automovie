import type { IDirection } from "./IDirection";

/**
 * Intersect an interior ray with its bracketing chord.
 *
 * The ray's signed areas against the two endpoints have opposite signs.
 * Divide by the chord length scale before forming their ratio.
 */
export function chordRadius(
  a: IDirection,
  ra: number,
  b: IDirection,
  rb: number,
  d: IDirection,
): number {
  if (d.angle === a.angle) return ra;
  if (d.angle === b.angle) return rb;
  const scale: number = Math.max(ra, rb);
  const left: number = (ra / scale) * (a.x * d.y - a.y * d.x);
  const right: number = (rb / scale) * (d.x * b.y - d.y * b.x);
  const t: number = left / (left + right);
  return (1 - t) * ra * (a.x * d.x + a.y * d.y) +
    t * rb * (b.x * d.x + b.y * d.y);
}
