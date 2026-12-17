import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * A point as the spline's coordinates.
 */
export function prepareHumanSettleCoordinates(
  point: IAutoMovieVector3,
): number[] {
  return [point.x, point.y, point.z];
}
