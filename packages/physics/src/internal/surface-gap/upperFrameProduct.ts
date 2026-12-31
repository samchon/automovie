import { AutoMovieGeometryMath } from "@automovie/geometry";

/** Upper endpoint of a signed frame product, including gradual underflow. */
export function upperFrameProduct(a: number, b: number): number {
  if (a === 0 || b === 0) return 0;
  const value: number = a * b;
  if (Math.abs(a) === 1 || Math.abs(b) === 1 || value === Infinity) return value;
  if (value === Number.MAX_VALUE) return Infinity;
  // Negative overflow still has a finite upper endpoint.
  return value === -Infinity ? -Number.MAX_VALUE :
    AutoMovieGeometryMath.adjacentFloat64(value, true);
}
