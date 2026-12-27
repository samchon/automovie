import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * Whether a point's coordinates leave room for every intermediate of the exact
 * tests.
 */
export function safeCoordinates(point: IAutoMovieVector3): boolean {
  // Leave room for differences, determinant products and quartic distance
  // intermediates in the original nearest-triangle routine.
  const limit: number = LIMIT;
  return (
    Math.abs(point.x) <= limit &&
    Math.abs(point.y) <= limit &&
    Math.abs(point.z) <= limit
  );
}

/** Two to the power 240. */
const LIMIT: number = AutoMovieGeometryMath.pow(2, 240);
