import { angleSpan } from "./angleSpan";

/** Interpolate the dimensionless scale around the template. */
export function scaledRadius(
  angle: number,
  radiusMm: number,
  from: number,
  to: number,
  left: number,
  right: number,
): number {
  if (left === right) return radiusMm * left;
  const t: number = angleSpan(from, angle) / angleSpan(from, to);
  return radiusMm * ((1 - t) * left + t * right);
}
