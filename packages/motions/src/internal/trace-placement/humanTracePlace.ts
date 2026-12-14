import {
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * A point of a frame, world metres.
 */
export function humanTracePlace(
  frame: IAutoMovieRigidTransform,
  local: IAutoMovieVector3,
): IAutoMovieVector3 {
  return AutoMovieCoreVector3.add(
    frame.position,
    AutoMovieCoreQuaternion.rotateVector(frame.rotation, local),
  );
}
