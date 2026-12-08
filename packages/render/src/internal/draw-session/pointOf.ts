import type { IAutoMovieVector3 } from "@automovie/interface";

/** A plain copy of a point. */
export function pointOf(point: IAutoMovieVector3): IAutoMovieVector3 {
  return { x: point.x, y: point.y, z: point.z };
}
