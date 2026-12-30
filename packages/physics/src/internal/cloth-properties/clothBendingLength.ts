import {
  AutoMovieGeometryBinary64Operations,
  AutoMovieGeometryMath,
} from "@automovie/geometry";
import type {
  IAutoMovieBinary64Dyadic,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import { measureProperty } from "../findings/measureProperty";

function bitsOf(value: bigint): number {
  let bits: number = 0;
  while (value > 0xffff_ffffn) {
    value >>= 32n;
    bits += 32;
  }
  return bits + 32 - Math.clz32(Number(value));
}

// Three factors within this symmetric exponent range keep the weight and cube normal.
const DIRECT_LIMIT: number = AutoMovieGeometryMath.pow(2, Math.floor(1022 / 3));
const INV_DIRECT_LIMIT: number = 1 / DIRECT_LIMIT;

/**
 * Compute cantilever bending length `c = (B / (density * gravity))^(1/3)` from
 * flexural rigidity per unit width, areal density, and gravity.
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
): IAutoMovieStagingResult<number> {
  if (density > 0 && density < Infinity && gravity > 0 && gravity < Infinity) {
    if (bending === 0) return { success: true, value: 0 };
    if (
      bending > 0 &&
      density >= INV_DIRECT_LIMIT && density <= DIRECT_LIMIT &&
      gravity >= INV_DIRECT_LIMIT && gravity <= DIRECT_LIMIT &&
      bending >= INV_DIRECT_LIMIT && bending <= DIRECT_LIMIT
    )
      return { success: true, value: AutoMovieGeometryMath.pow(bending / (density * gravity), 1 / 3) };
  }
  return measureProperty(
    "AutoMoviePhysicsClothProperties.bendingLength",
    [
      ["density", density, "kg/m²", "positive"],
      ["gravity", gravity, "m/s²", "positive"],
      ["bending", bending, "N·m", "nonnegative"],
    ],
    () => {
      if (bending === 0) return 0;
      if (
        Math.min(density, gravity, bending) >= INV_DIRECT_LIMIT &&
        Math.max(density, gravity, bending) <= DIRECT_LIMIT
      )
        return AutoMovieGeometryMath.pow(bending / (density * gravity), 1 / 3);
      // An unbounded factor has no significand. The law gives its limit, which lies outside the range.
      if (Math.max(density, gravity) === Infinity) return 0;
      if (bending === Infinity) return Infinity;

      const d: IAutoMovieBinary64Dyadic = AutoMovieGeometryMath.decomposeFiniteBinary64(density);
      const g: IAutoMovieBinary64Dyadic = AutoMovieGeometryMath.decomposeFiniteBinary64(gravity);
      const b: IAutoMovieBinary64Dyadic = AutoMovieGeometryMath.decomposeFiniteBinary64(bending);
      const weight: bigint = d.significand * g.significand;
      const exponent: number = b.exponent - d.exponent - g.exponent;
      // Remove a power of eight so the scaled cube lies between 1/2 and 8.
      // Only the largest scale can exceed that interval.
      const bits: number = bitsOf(b.significand) - bitsOf(weight);
      const scale: number = Math.min(1023, Math.floor((exponent + bits) / 3));
      if (scale === 1023) {
        // Compare the cube exactly at the two rounding boundaries of MAX_VALUE.
        // The half spacing at exponent 1023 is 2^970. Both ties round away from MAX_VALUE.
        const top: bigint = b.significand << BigInt(exponent - 3 * 970);
        const upper: bigint = (1n << 54n) - 1n;
        const lower: bigint = upper - 2n;
        if (top >= weight * upper * upper * upper) return Infinity;
        if (top > weight * lower * lower * lower) return Number.MAX_VALUE;
      }
      const cube: number = AutoMovieGeometryBinary64Operations.roundDyadicQuotient(
        { significand: b.significand, exponent: exponent - 3 * scale },
        { significand: weight, exponent: 0 },
      );
      return AutoMovieGeometryMath.pow(cube, 1 / 3) * AutoMovieGeometryMath.pow(2, scale);
    },
    bending === 0 ? "nonnegative" : "positive",
  );
}
