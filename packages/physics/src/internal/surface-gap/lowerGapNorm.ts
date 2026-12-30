import { AutoMovieGeometryMath } from "@automovie/geometry";

import { lowerSum } from "../clearance/lowerSum";

/** Norm of three nonnegative lower bounds, allowing for Geometry's three-ulp error. */
export function lowerGapNorm(x: number, y: number, z: number): number {
  if (x === 0 && y === 0) return z;
  if ((x === 0 || y === 0) && z === 0) return Math.max(x, y);
  const raw = AutoMovieGeometryMath.hypot(x, y, z);
  if (!Number.isFinite(raw)) return Math.max(x, y, z);
  return Math.max(x, y, z, lowerSum(raw, -4 * (Number.EPSILON * raw + Number.MIN_VALUE)));
}
