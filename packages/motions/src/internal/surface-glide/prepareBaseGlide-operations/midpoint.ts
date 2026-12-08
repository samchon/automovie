import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3 as Vector,
} from "@automovie/engine";
import type { IAutoMovieRigidTransform } from "@automovie/interface";

export function midpoint(a: IAutoMovieRigidTransform, b: IAutoMovieRigidTransform): IAutoMovieRigidTransform {
  return {
    position: Vector.scale(Vector.add(a.position, b.position), 0.5),
    rotation: AutoMovieEngineQuaternion.prepareSlerp(a.rotation, b.rotation)(
      0.5,
    ),
  };
}
