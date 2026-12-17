import { AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareSupportIntervalMaterialPoint } from "../locomotion/prepareSupportIntervalMaterialPoint";
import type { IMaterial } from "./IMaterial";
import type { IPoint } from "./IPoint";

/**
 * Carry a point pair in its named material when one was bound.
 */
export function prepareRetainedPoint(
  points: readonly [IAutoMovieVector3, IAutoMovieVector3],
  material: IMaterial | undefined,
): IPoint {
  if (material === undefined)
    return AutoMovieCoreVector3.prepareLerp(points[0], points[1]);
  const { index } = material;
  const read: (
    frame: IAutoMovieRigidTransform,
    ratio: number,
  ) => IAutoMovieVector3 =
    prepareSupportIntervalMaterialPoint(material.endpoints, points);
  return (ratio, sites) => read(sites[index]!, ratio);
}
