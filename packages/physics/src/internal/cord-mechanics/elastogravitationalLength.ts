import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { AutoMoviePhysicsCordMechanics } from "../../services/AutoMoviePhysicsCordMechanics";

/**
 * Compute the Euler-Bernoulli elastogravitational bending length
 * `ℓ_g = (B / (density * gravity))^(1/3)` over which an elastic rod bends
 * under its own weight.
 *
 * Returns `0` when flexural rigidity, linear mass density, or gravity is not
 * positive.
 *
 * @reference Audoly and Pomeau, "Elasticity and Geometry", Oxford University
 *   Press, 2010: the elastogravitational bending length `(B / (λ g))^(1/3)`
 *   of a heavy elastic rod.
 */
export function elastogravitationalLength(
  props: AutoMoviePhysicsCordMechanics.IBendingLengthProps,
): number {
  const { bend, density, gravity } = props;
  if (
    !(bend > 0) ||
    !Number.isFinite(bend) ||
    !(density > 0) ||
    !Number.isFinite(density) ||
    !(gravity > 0) ||
    !Number.isFinite(gravity)
  )
    return 0;
  return AutoMovieGeometryMath.pow(bend / (density * gravity), 1 / 3);
}
