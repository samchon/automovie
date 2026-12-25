/**
 * Compute flexural rigidity per unit width from areal density, gravity, and
 * cantilever bending length by Peirce's law `B = density * gravity * c^3`.
 *
 * Returns `0` when any input is non-positive.
 *
 * @param density Areal mass density, kg/m².
 * @param gravity Gravitational acceleration magnitude, m/s².
 * @param bendingLength Cantilever bending length `c`, m.
 * @returns Flexural rigidity per unit width, N·m.
 * @reference Peirce, "The 'handle' of cloth as a measurable quantity", Journal
 *   of the Textile Institute 21, 1930, T377: flexural rigidity as areal weight
 *   times the cube of the bending length.
 */
export function clothFlexuralRigidity(
  density: number,
  gravity: number,
  bendingLength: number,
): number {
  if (!(density > 0) || !(gravity > 0) || !(bendingLength > 0)) return 0;
  return density * gravity * bendingLength * bendingLength * bendingLength;
}
