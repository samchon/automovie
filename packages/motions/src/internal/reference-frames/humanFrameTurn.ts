import { AutoMovieCoreQuaternion } from "@automovie/core";
import type { IAutoMovieQuaternion } from "@automovie/interface";

import { UP } from "./UP";

/**
 * The rotation of a heading about +Y.
 *
 * @param yaw Degrees.
 * @returns The rotation.
 */
export function humanFrameTurn(yaw: number): IAutoMovieQuaternion {
  return AutoMovieCoreQuaternion.prepareAxisAngle(UP)(yaw);
}
