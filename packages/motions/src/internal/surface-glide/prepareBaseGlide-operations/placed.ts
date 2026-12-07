import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3 as Vector,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanFoot,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

export function placed(site: IAutoMovieRigidTransform, socket: IAutoMovieVector3): IAutoMovieMotionHumanFoot.IPlacement {
  return {
    ankle: Vector.subtract(
      site.position,
      AutoMovieEngineQuaternion.rotateVector(site.rotation, socket),
    ),
    rotation: site.rotation,
  };
}
