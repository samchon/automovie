import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

/** Metres between two places. */
export function distanceOf(a: IAutoMovieVector3, b: IAutoMovieVector3): number {
  return AutoMovieGeometryMath.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
}
