import { AutoMovieGeometryMath } from "@automovie/geometry";

/** Length of a vector, by the slower `hypot` only where a square leaves the range. */
export function norm3(x: number, y: number, z: number): number {
  const sq: number = x * x + y * y + z * z;
  return sq >= 1e-300 && sq <= 1e300
    ? Math.sqrt(sq)
    : AutoMovieGeometryMath.hypot(x, y, z);
}
