import {
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3 as Vector,
} from "@automovie/core";
import type { IAutoMovieRigidTransform } from "@automovie/interface";

export function midpoint(a: IAutoMovieRigidTransform, b: IAutoMovieRigidTransform): IAutoMovieRigidTransform {
  return {
    position: Vector.scale(Vector.add(a.position, b.position), 0.5),
    rotation: AutoMovieCoreQuaternion.prepareSlerp(a.rotation, b.rotation)(
      0.5,
    ),
  };
}
