/**
 * Second moment of area of a solid circular cross-section about any diameter,
 * `I = π r⁴ / 4`.
 *
 * Returns `0` when the radius is not positive.
 *
 * @reference Beer, Johnston, DeWolf and Mazurek, Mechanics of Materials, 7th
 *   ed., McGraw-Hill: second moment of area of a circular cross-section.
 * @param radius Cross-section radius, m.
 * @returns Second moment of area, m⁴.
 */
export function circularSecondMoment(radius: number): number {
  if (!(radius > 0) || !Number.isFinite(radius)) return 0;
  const square: number = radius * radius;
  // Apply π/4 before the final multiplication so r = 1e77 stays finite (~7.854e307).
  return (Math.PI / 4) * square * square;
}
