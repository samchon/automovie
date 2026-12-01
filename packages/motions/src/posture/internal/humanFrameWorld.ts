import type { IAutoMovieVector3 } from "@automovie/interface";

/*
 * Apply the original forward expression with a supplied origin and yaw
 * coefficients.
 */
export function humanFrameWorld(
  origin: IAutoMovieVector3,
  cosine: number,
  sine: number,
  local: IAutoMovieVector3,
): IAutoMovieVector3 {
  return {
    x: origin.x + local.x * cosine + local.z * sine,
    y: origin.y + local.y,
    z: origin.z - local.x * sine + local.z * cosine,
  };
}
