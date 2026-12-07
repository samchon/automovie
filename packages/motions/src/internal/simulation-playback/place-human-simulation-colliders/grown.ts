import type { IAutoMoviePhysicalShapeBounds } from "@automovie/interface";

import type { IBox as IPlaceHumanSimulationCollidersBox } from "./IBox";

/**
 * The box widened to a collider's bounds.
 */
export function grown(
  { minimum, maximum }: IPlaceHumanSimulationCollidersBox,
  { min, max }: IAutoMoviePhysicalShapeBounds.IResult,
): IPlaceHumanSimulationCollidersBox {
  return {
    minimum: {
      x: Math.min(minimum.x, min.x),
      y: Math.min(minimum.y, min.y),
      z: Math.min(minimum.z, min.z),
    },
    maximum: {
      x: Math.max(maximum.x, max.x),
      y: Math.max(maximum.y, max.y),
      z: Math.max(maximum.z, max.z),
    },
  };
}
