import type { IAutoMovieRigidTransform, IAutoMovieVector3 } from "@automovie/interface";
import { AutoMovieEngineVector3, AutoMovieEngineQuaternion } from "@automovie/engine";

/**
 * A point of a frame in the frame it is given in.
 */
export function preparePlace(
  at: IAutoMovieRigidTransform,
): (point: IAutoMovieVector3) => IAutoMovieVector3 {
  return (point: IAutoMovieVector3): IAutoMovieVector3 =>
    AutoMovieEngineVector3.add(
      at.position,
      AutoMovieEngineQuaternion.rotateVector(at.rotation, point),
    );
}
