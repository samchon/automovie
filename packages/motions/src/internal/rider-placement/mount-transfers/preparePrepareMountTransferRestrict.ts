import { AutoMovieEngineVector3 } from "@automovie/engine";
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
    const offset = AutoMovieEngineVector3.subtract(point, centre);
    const distance = AutoMovieEngineVector3.length(offset);
    return distance <= reach
      ? point
      : AutoMovieEngineVector3.add(
          centre,
          AutoMovieEngineVector3.scale(offset, reach / distance),
        );
  };
}
