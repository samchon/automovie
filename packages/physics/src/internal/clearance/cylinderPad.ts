/**
 * Metres by which rounding may move a stored corner of a prism around a cylinder.
 *
 * Each of two coordinates takes one cosine or sine and one product, at a prism radius of no
 * more than `sqrt(2)` times that of the cylinder. Eight units in the last place cover both
 * and the rounded normal of the side between two corners.
 */
export function cylinderPad(radius: number): number {
  return 8 * (Number.EPSILON * radius + Number.MIN_VALUE);
}
