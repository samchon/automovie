import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";

/**
 * A yaw in degrees measured from positive Z.
 */
export function readSurfaceBoardHeading(rotation: IAutoMovieQuaternion): number {
  const forward: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    rotation,
    {
      x: 0,
      y: 0,
      z: 1,
    },
  );
  return Math.atan2(forward.x, forward.z) / AutoMovieEngineQuaternion.DEG2RAD;
}
