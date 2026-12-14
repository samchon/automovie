import { AutoMovieCoreVector3 } from "@automovie/core";
import type { IAutoMovieVector3 } from "@automovie/interface";

/*
 * The closed-form geometric reach used by the transfer and single support.
 */
/**
 * Keep a point inside a ball, preserving the direction to its centre.
 */
export function preparePrepareMountTransferRestrict(
  centre: IAutoMovieVector3,
  reach: number,
): (point: IAutoMovieVector3) => IAutoMovieVector3 {
  return (point: IAutoMovieVector3): IAutoMovieVector3 => {
    const offset = AutoMovieCoreVector3.subtract(point, centre);
    const distance = AutoMovieCoreVector3.length(offset);
    return distance <= reach
      ? point
      : AutoMovieCoreVector3.add(
          centre,
          AutoMovieCoreVector3.scale(offset, reach / distance),
        );
  };
}
