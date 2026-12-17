import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * A vector among the coordinates.
 */
export function prepareHumanPostureTrajectoryPointAt(
  c: readonly number[],
  at: number,
): IAutoMovieVector3 {
  return { x: c[at]!, y: c[at + 1]!, z: c[at + 2]! };
}
