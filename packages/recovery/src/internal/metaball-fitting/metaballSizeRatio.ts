/**
 * Visible size of a lone ball over its support radius.
 *
 * The density `a (1 - x²)³` equals one at `x² = 1 - a^(-1/3)`. The exponential
 * form keeps the digits of a hardness close to one.
 *
 * @param hardness Density at the centre, greater than one.
 */
export function metaballSizeRatio(hardness: number): number {
  return Math.sqrt(-Math.expm1(-Math.log(hardness) / 3));
}
