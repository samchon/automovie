import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Express a rigid prop's local anchor offset in world metres.
 */
function place(
  frame: IAutoMovieRigidTransform,
  offset: IAutoMovieVector3,
): IAutoMovieVector3 {
  return AutoMovieEngineVector3.add(
    frame.position,
    AutoMovieEngineQuaternion.rotateVector(frame.rotation, offset),
  );
}

export { place as placeHumanSoftBoundaryAnchor };
