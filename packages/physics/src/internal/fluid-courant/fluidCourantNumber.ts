import {
  AutoMovieGeometryBinary64Operations,
  AutoMovieGeometryMath,
} from "@automovie/geometry";
import type { IAutoMovieFluidDomain } from "@automovie/interface";

import { binaryExponent } from "./binaryExponent";

const powBinary64 = AutoMovieGeometryBinary64Operations.powBinary64;

/**
 * The gravity-wave Courant expression `dt * sqrt(g * H) * sqrt(1/dx² + 1/dz²)`
 * at the solver's design reference depth, scaling extreme operands by powers
 * of two before combining them.
 */
export function fluidCourantNumber(domain: IAutoMovieFluidDomain): number {
  const { fixedStepDuration: dt, gravity, referenceDepth } = domain.solver;
  const { cellX, cellZ } = domain.grid;
  const minimum: number = Math.min(dt, gravity, referenceDepth, cellX, cellZ);
  const maximum: number = Math.max(dt, gravity, referenceDepth, cellX, cellZ);
  // At most three powers of this input scale contribute to the expression.
  // This range keeps the direct intermediate products and quotients normal.
  const directLimit: number = powBinary64(2, 128);
  if (
    minimum <= 0 ||
    Math.abs(maximum) === Infinity ||
    (minimum >= 1 / directLimit && maximum <= directLimit)
  )
    return (
      dt *
      Math.sqrt(gravity * referenceDepth) *
      Math.sqrt(1 / (cellX * cellX) + 1 / (cellZ * cellZ))
    );

  // Factor the reciprocal norm by the shortest cell side. The remaining
  // directional factor lies between one and sqrt(2).
  const shortest: number = Math.min(cellX, cellZ);
  const longest: number = Math.max(cellX, cellZ);
  const rootGravity: number = Math.sqrt(gravity);
  const rootDepth: number = Math.sqrt(referenceDepth);
  const clockPower: number = binaryExponent(dt);
  const gravityPower: number = binaryExponent(rootGravity);
  const depthPower: number = binaryExponent(rootDepth);
  const spacingPower: number = binaryExponent(shortest);
  const wave: number =
    (dt / powBinary64(2, clockPower)) *
    (rootGravity / powBinary64(2, gravityPower)) *
    (rootDepth / powBinary64(2, depthPower));
  const coefficient: number =
    (wave /
      (shortest /
      powBinary64(2, spacingPower))) *
      AutoMovieGeometryMath.hypot(1, shortest / longest);

  // Restore the combined scale in two powers to retain subnormal results.
  const exponent: number =
    clockPower + gravityPower + depthPower - spacingPower;
  const shift: number = Math.max(-1022, Math.min(1023, exponent));
  return coefficient * powBinary64(2, exponent - shift) * powBinary64(2, shift);
}
