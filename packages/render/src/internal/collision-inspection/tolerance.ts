import { AutoMovieGeometrySingleRounding } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * Pose error plus the single-precision allowance at these coordinates.
 *
 * The allowance is a share of the coordinates alone, so a scene and the same
 * scene at another size are judged alike. The surfaces' own size is in `error`.
 */
export function tolerance(
  error: number,
  first: IAutoMovieVector3,
  second: IAutoMovieVector3 = first,
): number {
  return (
    error +
    AutoMovieGeometrySingleRounding.reach(
      first.x, first.y, first.z,
      second.x, second.y, second.z,
    )
  );
}
