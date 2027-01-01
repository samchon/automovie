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
  // Form both weights directly. On a long thin chord, subtracting the
  // larger one from one can lose the entire contribution of the long ray.
  const sum: number = left + right;
  if (left > 0 && right > 0) {
    const x: number = (right / sum) * ra;
    const y: number = (left / sum) * rb;
    if (x > 0 && y > 0)
      return x * (a.x * d.x + a.y * d.y) + y * (b.x * d.x + b.y * d.y);
  }
  return Infinity;
}
