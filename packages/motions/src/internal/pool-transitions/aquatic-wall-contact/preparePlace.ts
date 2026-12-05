import { AutoMovieEngineVector3, AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { ISurface as IHumanSupportStepPlantsSurface } from "../../carrier-support/human-support-step-plants/ISurface";

/**
 * A point of the wall's frame, in the world at a displayed face.
 */
export function preparePlace(
  point: IAutoMovieVector3,
): (wall: IHumanSupportStepPlantsSurface) => IAutoMovieVector3 {
  return (wall: IHumanSupportStepPlantsSurface): IAutoMovieVector3 =>
    AutoMovieEngineVector3.add(
      wall.origin,
      AutoMovieEngineQuaternion.rotateVector(wall.rotation, point),
    );
}
