import type { IAutoMovieStagingResult } from "@automovie/interface";

import { measureProperty } from "../findings/measureProperty";
import { cantileverBendingLength } from "./cantileverBendingLength";

/**
 * Measure the cantilever bending length of a fabric, m.
 *
 * @param density Areal mass density, kg/m².
 * @param gravity Gravitational acceleration magnitude, m/s².
 * @param bending Flexural rigidity per unit width, N·m.
 */
export function clothBendingLength(
  density: number,
  gravity: number,
  bending: number,
): IAutoMovieStagingResult<number> {
  const valid: boolean = density > 0 && gravity > 0 && bending >= 0;
  const value: number = valid ? cantileverBendingLength(density, gravity, bending) : 0;
  if (valid && (value > 0 || bending === 0) && value < Infinity) return { success: true, value };
  return measureProperty(
    "AutoMoviePhysicsClothProperties.bendingLength",
    [
      ["density", density, "kg/m²", "positive"],
      ["gravity", gravity, "m/s²", "positive"],
      ["bending", bending, "N·m", "nonnegative"],
    ],
    () => value,
    bending === 0 ? "nonnegative" : "positive",
  );
}
