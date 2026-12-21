import { AutoMovieGeometryGravity } from "@automovie/geometry";

/**
 * Seconds to descend a nonnegative distance in metres from rest.
 * Invert the vertical displacement of prepareBallisticProjectileKinematics.
 */
export function freeFallTime(drop: number): number {
  if (!(drop >= 0 && Number.isFinite(drop))) throw new RangeError("Invalid fall distance");
  return Math.sqrt(drop) * Math.sqrt(2 / AutoMovieGeometryGravity.STANDARD);
}
