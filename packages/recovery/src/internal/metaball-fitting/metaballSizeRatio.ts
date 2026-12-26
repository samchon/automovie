import { AutoMovieGeometryMath } from "@automovie/geometry";

/**
 * Visible size of a lone ball over its support radius.
 *
 * The density `a (1 - x²)³` equals one at `x² = 1 - a^(-1/3)`. The exponential
 * series near zero keeps the digits of a hardness close to one.
 *
 * @param hardness Density at the centre, greater than one.
 */
export function metaballSizeRatio(hardness: number): number {
  const exponent: number = -AutoMovieGeometryMath.log(hardness) / 3;
  const gap: number =
    Math.abs(exponent) < 1e-3
      ? -exponent *
        (1 +
          exponent *
            (0.5 + exponent * (1 / 6 + exponent * (1 / 24 + exponent / 120))))
      : 1 - AutoMovieGeometryMath.exp(exponent);
  return Math.sqrt(gap);
}
