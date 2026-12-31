import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { AutoMoviePhysicsCordMechanics } from "../../services/AutoMoviePhysicsCordMechanics";
import { measureProperty } from "../findings/measureProperty";

const ROOT_PI: number = Math.sqrt(Math.PI);

/**
 * Compute the circular cross-section radius `r = √(width * thickness / π)`
 * enclosing the same area as a rectangular cord cross-section.
 */
export function rectangularEquivalentRadius(
  props: AutoMoviePhysicsCordMechanics.IRectangularSectionProps,
): IAutoMovieStagingResult<number> {
  const { width, thickness } = props;
  const valid = width > 0 && thickness > 0;
  const value = valid ? calculate(width, thickness) : 0;
  // A valid measurement may overflow or lose a positive result to underflow.
  if (valid && value > 0 && value < Infinity)
    return { success: true, value };
  return measureProperty(
    "AutoMoviePhysicsCordMechanics.equivalentCircularRadius",
    [
      ["width", width, "m", "positive"],
      ["thickness", thickness, "m", "positive"],
    ],
    () => value,
    "positive",
  );
}

function calculate(width: number, thickness: number): number {
  // Taking the roots first keeps the intermediate area in range.
  return (Math.sqrt(width) * Math.sqrt(thickness)) / ROOT_PI;
}
