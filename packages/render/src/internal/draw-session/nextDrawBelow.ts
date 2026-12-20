import { AutoMovieGeometryMath } from "@automovie/geometry";
/**
 * The largest double below a positive finite `value`, the last second before
 * it; `value` itself for zero. The last entry's infinite next start, which no
 * second reaches, reads the largest finite second.
 */
export function nextDrawBelow(value: number): number {
  if (value <= 0) return value;
  if (value === Infinity) return Number.MAX_VALUE;
  return AutoMovieGeometryMath.adjacentFloat64(value, false);
}
