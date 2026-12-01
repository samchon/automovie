import type { IAutoMovieVector3 } from "@automovie/interface";

/*
 * Apply the original forward expression with the yaw coefficients and a
 * supplied origin.
 */
export function prepareHumanFrameWorld(
  cosine: number,
  sine: number,
): (origin: IAutoMovieVector3, local: IAutoMovieVector3) => IAutoMovieVector3 {
  return (
    origin: IAutoMovieVector3,
    local: IAutoMovieVector3,
  ): IAutoMovieVector3 => ({
    x: origin.x + local.x * cosine + local.z * sine,
    y: origin.y + local.y,
    z: origin.z - local.x * sine + local.z * cosine,
  });
}
