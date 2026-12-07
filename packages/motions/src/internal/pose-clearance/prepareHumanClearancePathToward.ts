import type { IAutoMovieMotionHumanClearance } from "@automovie/interface";

/**
 * A point a ratio of the way from one point to another.
 */
export function prepareHumanClearancePathToward(
  a: IAutoMovieMotionHumanClearance.IPoint,
  b: IAutoMovieMotionHumanClearance.IPoint,
): (u: number) => IAutoMovieMotionHumanClearance.IPoint {
  const z: number = b.z - a.z;
  const y: number = b.y - a.y;
  return (u: number): IAutoMovieMotionHumanClearance.IPoint => ({
    z: a.z + z * u,
    y: a.y + y * u,
  });
}
