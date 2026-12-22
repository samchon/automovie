import { AutoMovieGeometryGravity } from "@automovie/geometry";

/**
 * Seconds to descend a nonnegative distance in metres, from rest or from an
 * upward speed in m/s that is negative for a body already falling.
 * Invert the vertical displacement of prepareBallisticProjectileKinematics; the
 * descending form is rationalised, as the plain difference cancels.
 */
export function freeFallTime(drop: number, upward: number = 0): number {
  if (drop < 0) throw new RangeError("Invalid fall distance");
  const g: number = AutoMovieGeometryGravity.STANDARD;
  const landing: number = Math.hypot(upward, Math.sqrt(2 * g * drop));
  return upward >= 0 ? (upward + landing) / g : (2 * drop) / (landing - upward);
}
