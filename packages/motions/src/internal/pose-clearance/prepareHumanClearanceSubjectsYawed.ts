import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieQuaternion } from "@automovie/interface";

/**
 * A turn about world +Y, degrees.
 */
export function prepareHumanClearanceSubjectsYawed(): (
  degrees: number,
) => IAutoMovieQuaternion {
  return AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 });
}
