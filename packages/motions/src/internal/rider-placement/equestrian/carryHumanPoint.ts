import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * A point given in a frame, in the world.
 */
export function carryHumanPoint(
  frame: IAutoMovieRigidTransform,
  point: IAutoMovieVector3,
): IAutoMovieVector3 {
  const turned: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    frame.rotation,
    point,
  );
  return {
    x: frame.position.x + turned.x,
    y: frame.position.y + turned.y,
    z: frame.position.z + turned.z,
  };
}
