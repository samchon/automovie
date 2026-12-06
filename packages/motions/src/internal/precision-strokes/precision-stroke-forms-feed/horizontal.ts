import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * The horizontal unit direction from a point to the shot's target.
 */
export function horizontal(
  from: IAutoMovieVector3,
  to: IAutoMovieVector3,
): IAutoMovieVector3 {
  const x: number = to.x - from.x;
  const z: number = to.z - from.z;
  const length: number = Math.hypot(x, z);
  return { x: x / length, y: 0, z: z / length };
}
