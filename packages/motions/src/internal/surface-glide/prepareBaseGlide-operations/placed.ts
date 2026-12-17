import {
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3 as Vector,
} from "@automovie/core";
import type {
  IAutoMovieMotionHumanFoot,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

export function placed(
  site: IAutoMovieRigidTransform,
  socket: IAutoMovieVector3,
): IAutoMovieMotionHumanFoot.IPlacement {
  return {
    ankle: Vector.subtract(
      site.position,
      AutoMovieCoreQuaternion.rotateVector(site.rotation, socket),
    ),
    rotation: site.rotation,
  };
}
