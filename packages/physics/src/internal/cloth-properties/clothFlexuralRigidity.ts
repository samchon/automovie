import type { IAutoMovieStagingResult } from "@automovie/interface";

import { measureProperty } from "../findings/measureProperty";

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
  return measureProperty(
    "AutoMoviePhysicsClothProperties.flexuralRigidity",
    [
      ["density", density, "kg/m²", "positive"],
      ["gravity", gravity, "m/s²", "positive"],
      ["bendingLength", bendingLength, "m", "nonnegative"],
    ],
    () => bendingLength === 0 ? 0 : density * gravity * bendingLength * bendingLength * bendingLength,
  );
}
