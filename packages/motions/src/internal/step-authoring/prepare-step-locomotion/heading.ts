import type { IAutoMovieVector3 } from "@automovie/interface";

/** Horizontal heading about +Y in degrees. */
export function heading(
  from: IAutoMovieVector3,
  to: IAutoMovieVector3,
): number {
  return (Math.atan2(to.x - from.x, to.z - from.z) * 180) / Math.PI;
}
