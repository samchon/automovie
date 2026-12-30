import type { IAutoMovieStagingResult } from "@automovie/interface";

import { measureProperty } from "../findings/measureProperty";
import { circularSecondMoment } from "./circularSecondMoment";

/** Measure a circular section about a diameter, in metres to the fourth power. */
export function measureCircularSection(
  radius: number,
): IAutoMovieStagingResult<number> {
  if (radius > 0 && radius < Infinity) {
    const value: number = circularSecondMoment(radius);
    if (value > 0 && value < Infinity) return { success: true, value };
  }
  return measureProperty(
    "AutoMoviePhysicsBeamMechanics.circularSecondMoment",
    [["radius", radius, "m", "positive"]],
    () => circularSecondMoment(radius),
  );
}
