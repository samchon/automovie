/**
 * Second moment of area of a solid circular cross-section about any diameter,
 * `I = π r⁴ / 4`.
 *
 * Returns `0` when the radius is not positive.
 *
 * @param radius Cross-section radius, m.
 * @returns Second moment of area, m⁴.
 */
export function circularSecondMoment(radius: number): number {
  if (!(radius > 0) || !Number.isFinite(radius)) return 0;
  const square: number = radius * radius;
  return (Math.PI * square * square) / 4;
}
