import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { AutoMoviePhysicsCordMechanics } from "../../services/AutoMoviePhysicsCordMechanics";
import { measureProperty } from "../findings/measureProperty";

/**
 * Compute the circular cross-section radius `r = √(width * thickness / π)`
 * enclosing the same area as a rectangular cord cross-section.
 */
export function rectangularEquivalentRadius(
  props: AutoMoviePhysicsCordMechanics.IRectangularSectionProps,
): IAutoMovieStagingResult<number> {
  const { width, thickness } = props;
  return measureProperty(
    "AutoMoviePhysicsCordMechanics.equivalentCircularRadius",
    [
      ["width", width, "m", "positive"],
      ["thickness", thickness, "m", "positive"],
    ],
    () => {
      // Taking the roots first keeps the intermediate area in range.
      return (Math.sqrt(width) * Math.sqrt(thickness)) / Math.sqrt(Math.PI);
    },
    "positive",
  );
}
