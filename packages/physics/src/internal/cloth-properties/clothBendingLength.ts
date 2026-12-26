import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieStagingResult } from "@automovie/interface";

import { measureProperty } from "../findings/measureProperty";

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
  return measureProperty(
    "AutoMoviePhysicsClothProperties.bendingLength",
    [
      ["density", density, "kg/m²", "positive"],
      ["gravity", gravity, "m/s²", "positive"],
      ["bending", bending, "N·m", "nonnegative"],
    ],
    () => bending === 0 ? 0 : AutoMovieGeometryMath.pow(bending / (density * gravity), 1 / 3),
  );
}
