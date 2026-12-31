import { AutoMovieGeometryVectorsOperations } from "@automovie/geometry";

/** Sine of an angle that rounding makes between two speeds in one direction, dimensionless. */
const LINE: number = 1 / 1_073_741_824;

/** Whether a speed keeps its direction and does not turn back. A speed of 0 has every direction. */
export function goesOnLine(first: readonly number[], last: readonly number[]): boolean {
  return AutoMovieGeometryVectorsOperations.dot(first, last) >= 0 &&
    AutoMovieGeometryVectorsOperations.norm(AutoMovieGeometryVectorsOperations.cross(first, last)) <= LINE * AutoMovieGeometryVectorsOperations.norm(first) * AutoMovieGeometryVectorsOperations.norm(last);
}
