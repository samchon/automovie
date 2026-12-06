import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * Find the unit axis perpendicular from world up, using +Z when the axis is
 * near vertical.
 */
export function readStrikingRollHandAside(along: IAutoMovieVector3): IAutoMovieVector3 {
  return AutoMovieEngineVector3.normalize(
    AutoMovieEngineVector3.cross(
      along,
      Math.abs(along.y) < 0.9 ? { x: 0, y: 1, z: 0 } : { x: 0, y: 0, z: 1 },
    ),
  );
}
