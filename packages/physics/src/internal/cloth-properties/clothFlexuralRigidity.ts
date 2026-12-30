import {
  AutoMovieGeometryBinary64Operations,
  AutoMovieGeometryMath,
} from "@automovie/geometry";
import type {
  IAutoMovieBinary64Dyadic,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import { measureProperty } from "../findings/measureProperty";

// Five factors within this symmetric exponent range keep every product normal.
const DIRECT_LIMIT: number = AutoMovieGeometryMath.pow(2, Math.floor(1022 / 5));
const INV_DIRECT_LIMIT: number = 1 / DIRECT_LIMIT;

/**
 * Compute flexural rigidity per unit width from areal density, gravity, and
 * cantilever bending length by Peirce's law `B = density * gravity * c^3`.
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
): IAutoMovieStagingResult<number> {
  if (density > 0 && density < Infinity && gravity > 0 && gravity < Infinity) {
    if (bendingLength === 0) return { success: true, value: 0 };
    if (
      bendingLength > 0 &&
      density >= INV_DIRECT_LIMIT && density <= DIRECT_LIMIT &&
      gravity >= INV_DIRECT_LIMIT && gravity <= DIRECT_LIMIT &&
      bendingLength >= INV_DIRECT_LIMIT && bendingLength <= DIRECT_LIMIT
    )
      return { success: true, value: density * gravity * bendingLength * bendingLength * bendingLength };
  }
  return measureProperty(
    "AutoMoviePhysicsClothProperties.flexuralRigidity",
    [
      ["density", density, "kg/m²", "positive"],
      ["gravity", gravity, "m/s²", "positive"],
      ["bendingLength", bendingLength, "m", "nonnegative"],
    ],
    () => {
      if (bendingLength === 0) return 0;
      if (
        Math.min(density, gravity, bendingLength) >= INV_DIRECT_LIMIT &&
        Math.max(density, gravity, bendingLength) <= DIRECT_LIMIT
      )
        return density * gravity * bendingLength * bendingLength * bendingLength;
      // An unbounded factor has no significand. The law gives its limit, which lies outside the range.
      if (Math.max(density, gravity, bendingLength) === Infinity) return Infinity;

      // A weight that would round to zero can still give a normal rigidity.
      // Combine the binary exponents before rounding the five-factor product.
      const d: IAutoMovieBinary64Dyadic = AutoMovieGeometryMath.decomposeFiniteBinary64(density);
      const g: IAutoMovieBinary64Dyadic = AutoMovieGeometryMath.decomposeFiniteBinary64(gravity);
      const c: IAutoMovieBinary64Dyadic = AutoMovieGeometryMath.decomposeFiniteBinary64(bendingLength);
      return AutoMovieGeometryBinary64Operations.roundDyadicQuotient(
        {
          significand: d.significand * g.significand * c.significand * c.significand * c.significand,
          exponent: d.exponent + g.exponent + 3 * c.exponent,
        },
        { significand: 1n, exponent: 0 },
      );
    },
    bendingLength === 0 ? "nonnegative" : "positive",
  );
}
