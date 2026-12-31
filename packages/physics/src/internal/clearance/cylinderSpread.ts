import { AutoMovieGeometryMath } from "@automovie/geometry";

import { cylinderPad } from "./cylinderPad";
import { upperSum } from "./upperSum";

/**
 * Certified upper bound on how far the prism of `sides` flat faces built by
 * {@link encloseCylinder} stands out of a cylinder of `radius` metres.
 *
 * Uses `1 / cos(theta) - 1 = 2 * sin^2(theta / 2) / cos(theta)` to eliminate
 * catastrophic cancellation at large `sides`, and takes the maximum with the
 * exact overhang of the outward-rounded circumscribed radius. The prism is
 * widened by two allowances of {@link cylinderPad}, and the third covers the
 * rounding of its corners outward.
 */
export function cylinderSpread(radius: number, sides: number): number {
  if (radius === 0) return 0;
  const angle: number = Math.PI / sides;
  const cosine: number = AutoMovieGeometryMath.adjacentFloat64(
    AutoMovieGeometryMath.cos(angle),
    false,
  );
  const sine: number = AutoMovieGeometryMath.sin(angle / 2);
  const outer: number = AutoMovieGeometryMath.adjacentFloat64(
    radius / cosine,
    true,
  );
  const analytic: number = AutoMovieGeometryMath.adjacentFloat64(
    (radius * (2 * sine * sine)) / cosine,
    true,
  );
  return upperSum(Math.max(outer - radius, analytic), 3 * cylinderPad(radius));
}
