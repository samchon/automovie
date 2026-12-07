import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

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
