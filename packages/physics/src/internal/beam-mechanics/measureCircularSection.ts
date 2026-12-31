import type { IAutoMovieStagingResult } from "@automovie/interface";

import { measureProperty } from "../findings/measureProperty";
import { circularSecondMoment } from "./circularSecondMoment";

/** Measure a circular section about a diameter, in metres to the fourth power. */
export function measureCircularSection(
  radius: number,
): IAutoMovieStagingResult<number> {
  const value: number = radius > 0 ? circularSecondMoment(radius) : 0;
  if (value > 0 && value < Infinity) return { success: true, value };
  return measureProperty(
    "AutoMoviePhysicsBeamMechanics.circularSecondMoment",
    [["radius", radius, "m", "positive"]],
    () => value,
    "positive",
  );
}
