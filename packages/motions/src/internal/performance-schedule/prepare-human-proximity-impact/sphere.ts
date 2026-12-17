import type { IAutoMoviePhysicalShapeSphere } from "@automovie/interface";

import { ORIGIN } from "../../reference-frames/ORIGIN";

/** A proximity sphere of the radius at the origin. */
export function sphere(
  id: string,
  radius: number,
): IAutoMoviePhysicalShapeSphere {
  return {
    id,
    kind: "sphere",
    material: "proximity",
    transform: ORIGIN,
    radius,
  };
}
