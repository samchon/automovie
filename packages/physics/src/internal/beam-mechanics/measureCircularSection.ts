import type { IAutoMovieStagingResult } from "@automovie/interface";

import { measureProperty } from "../findings/measureProperty";
import { circularSecondMoment } from "./circularSecondMoment";

/** Measure a circular section about a diameter, in metres to the fourth power. */
export function measureCircularSection(
  radius: number,
): IAutoMovieStagingResult<number> {
  return measureProperty(
    "AutoMoviePhysicsBeamMechanics.circularSecondMoment",
    [["radius", radius, "m", "positive"]],
    () => circularSecondMoment(radius),
  );
}
