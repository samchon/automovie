import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { AutoMoviePhysicsCordMechanics } from "../../services/AutoMoviePhysicsCordMechanics";
import { measureProperty } from "../findings/measureProperty";

/** Smallest normal binary64 number. Below it an intermediate loses significant bits. */
const MIN_NORMAL: number = Number.MIN_VALUE / Number.EPSILON;

/**
 * Compute the Euler-Bernoulli elastogravitational bending length
 * `ℓ_g = (B / (density * gravity))^(1/3)` over which an elastic rod bends
 * under its own weight.
 *
 * @reference Audoly and Pomeau, "Elasticity and Geometry", Oxford University
 *   Press, 2010: the elastogravitational bending length `(B / (λ g))^(1/3)`
 *   of a heavy elastic rod.
 */
export function elastogravitationalLength(
  props: AutoMoviePhysicsCordMechanics.IBendingLengthProps,
): IAutoMovieStagingResult<number> {
  const { bend, density, gravity } = props;
  const valid = bend >= 0 && density > 0 && gravity > 0;
  const value = valid ? calculate(bend, density, gravity) : 0;
  // A valid measurement may overflow or lose a positive result to underflow.
  if (valid && (value > 0 || (value === 0 && (bend === 0))) && value < Infinity)
    return { success: true, value };
  return measureProperty(
    "AutoMoviePhysicsCordMechanics.bendingLength",
    [
      ["bend", bend, "N·m²", "nonnegative"],
      ["density", density, "kg/m", "positive"],
      ["gravity", gravity, "m/s²", "positive"],
    ],
    () => value,
    bend === 0 ? "nonnegative" : "positive",
  );
}

function calculate(bend: number, density: number, gravity: number): number {
  if (bend === 0) return 0;
  const weight: number = density * gravity;
  const cube: number = bend / weight;
  if (weight >= MIN_NORMAL && cube >= MIN_NORMAL && cube < Infinity)
    return AutoMovieGeometryMath.pow(cube, 1 / 3);
  // Split the root before a product or quotient loses range or precision.
  return AutoMovieGeometryMath.pow(bend, 1 / 3) /
    (AutoMovieGeometryMath.pow(density, 1 / 3) * AutoMovieGeometryMath.pow(gravity, 1 / 3));
}
