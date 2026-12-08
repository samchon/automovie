import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * Whether a point's coordinates leave room for every intermediate of the exact
 * tests.
 */
export function safeCoordinates(point: IAutoMovieVector3): boolean {
  // Leave room for differences, determinant products and quartic distance
  // intermediates in the original nearest-triangle routine.
  const limit: number = 2 ** 240;
  return (
    Math.abs(point.x) <= limit &&
    Math.abs(point.y) <= limit &&
    Math.abs(point.z) <= limit
  );
}
