import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * The rotation that turns +Y onto a unit direction.
 */
export function wallRunHumanWallRunUpTo(normal: IAutoMovieVector3): IAutoMovieQuaternion {
  const axis: IAutoMovieVector3 = { x: normal.z, y: 0, z: -normal.x };
  const length: number = AutoMovieEngineVector3.length(axis);
  if (length === 0)
    return normal.y >= 0
      ? AutoMovieEngineQuaternion.identity()
      : AutoMovieEngineQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(180);
  return AutoMovieEngineQuaternion.prepareAxisAngle(axis)(
    (Math.acos(Math.max(-1, Math.min(1, normal.y))) * 180) / Math.PI,
  );
}
