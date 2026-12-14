import {
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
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
    AutoMovieCoreVector3.add(
      at.position,
      AutoMovieCoreQuaternion.rotateVector(at.rotation, point),
    );
}
