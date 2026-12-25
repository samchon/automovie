import { AutoMovieGeometryMath } from "@automovie/geometry";

/**
 * Compute cantilever bending length `c = (B / (density * gravity))^(1/3)` from
 * flexural rigidity per unit width, areal density, and gravity.
 *
 * Returns `0` when flexural rigidity is non-positive or areal weight is not
 * positive.
 *
 * @param density Areal mass density, kg/m².
 * @param gravity Gravitational acceleration magnitude, m/s².
 * @param bending Flexural rigidity per unit width, N·m.
 * @returns Cantilever bending length, m.
 * @reference Peirce, "The 'handle' of cloth as a measurable quantity", Journal
 *   of the Textile Institute 21, 1930, T377: cantilever bending length from
 *   flexural rigidity and areal weight.
 */
export function clothBendingLength(
  density: number,
  gravity: number,
  bending: number,
): number {
  if (!(density > 0) || !(gravity > 0) || !(bending > 0)) return 0;
  return AutoMovieGeometryMath.pow(bending / (density * gravity), 1 / 3);
}
