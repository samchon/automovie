import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * Apply the original inverse expression with a supplied origin and yaw
 * coefficients.
 *
 * @param origin The frame's world origin.
 * @param cosine The yaw's cosine.
 * @param sine The yaw's sine.
 * @returns The reader of a world point's local coordinates.
 */
export function prepareHumanFrameRelative(
  origin: IAutoMovieVector3,
  cosine: number,
  sine: number,
): (world: IAutoMovieVector3) => IAutoMovieVector3 {
  return (world: IAutoMovieVector3): IAutoMovieVector3 => {
    const dx: number = world.x - origin.x;
    const dz: number = world.z - origin.z;
    return {
      x: dx * cosine - dz * sine,
      y: world.y - origin.y,
      z: dx * sine + dz * cosine,
    };
  };
}
