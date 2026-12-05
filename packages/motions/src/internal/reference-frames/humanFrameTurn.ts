import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieQuaternion } from "@automovie/interface";

/**
 * The rotation of a heading about +Y.
 *
 * @param yaw Degrees.
 * @returns The rotation.
 */
export function humanFrameTurn(yaw: number): IAutoMovieQuaternion {
  return AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(yaw);
}
