import type { IAutoMovieVector3 } from "@automovie/interface";
import { AutoMovieEngineVector3 } from "@automovie/engine";

/**
 * The angle between two unit directions, degrees.
 */
export function catchAngleBetween(a: IAutoMovieVector3, b: IAutoMovieVector3): number {
  return (
    (Math.atan2(
      AutoMovieEngineVector3.length(AutoMovieEngineVector3.cross(a, b)),
      AutoMovieEngineVector3.dot(a, b),
    ) * 180) /
    Math.PI
  );
}
