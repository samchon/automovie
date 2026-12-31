import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { AutoMoviePhysicsCordMechanics } from "../../services/AutoMoviePhysicsCordMechanics";
import { measureProperty } from "../findings/measureProperty";

/** Spread the bare and additional mass evenly over the unstretched length. */
export function cordDensity(
  { mass, spread, length }: AutoMoviePhysicsCordMechanics.IDensityProps,
): IAutoMovieStagingResult<number> {
  const whole: number = mass + spread;
  return measureProperty(
    "AutoMoviePhysicsCordMechanics.density",
    [
      ["mass", mass, "kg", "nonnegative"],
      ["spread mass", spread, "kg", "nonnegative"],
      ["length", length, "m", "positive"],
    ],
    () => whole / length,
    whole > 0 ? "positive" : "nonnegative",
  );
}
