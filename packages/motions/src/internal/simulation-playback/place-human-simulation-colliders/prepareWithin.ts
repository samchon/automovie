import type { IAutoMoviePhysicalShapeBounds } from "@automovie/interface";

import type { IBox as IPlaceHumanSimulationCollidersBox } from "./IBox";

/**
 * Whether a collider's bounds meet the box.
 */
export function prepareWithin({
  minimum,
  maximum,
}: IPlaceHumanSimulationCollidersBox): (
  bounds: IAutoMoviePhysicalShapeBounds.IResult,
) => boolean {
  return ({ min, max }: IAutoMoviePhysicalShapeBounds.IResult): boolean =>
    min.x <= maximum.x &&
    minimum.x <= max.x &&
    min.y <= maximum.y &&
    minimum.y <= max.y &&
    min.z <= maximum.z &&
    minimum.z <= max.z;
}
