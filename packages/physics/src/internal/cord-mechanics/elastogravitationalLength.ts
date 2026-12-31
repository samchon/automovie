import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { AutoMoviePhysicsCordMechanics } from "../../services/AutoMoviePhysicsCordMechanics";
import { cantileverBendingLength } from "../cloth-properties/cantileverBendingLength";
import { measureProperty } from "../findings/measureProperty";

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
  const value = valid ? cantileverBendingLength(density, gravity, bend) : 0;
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
