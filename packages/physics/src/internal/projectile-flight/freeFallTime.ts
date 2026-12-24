import { AutoMovieGeometryGravity } from "@automovie/geometry";

/**
 * Seconds to descend a nonnegative distance in metres, from rest or from an
 * upward speed in m/s that is negative for a body already falling.
 * Invert the vertical displacement of prepareBallisticProjectileKinematics; the
 * descending form is rationalised, as the plain difference cancels.
 *
 * The square root is taken of the 256th part and scaled back by 16. Both are
 * powers of two, so the rounding stays and every representable drop has a time.
 */
export function freeFallTime(drop: number, upward: number = 0): number {
  if (drop < 0) throw new RangeError("Invalid fall distance");
  const g: number = AutoMovieGeometryGravity.STANDARD;
  const landing: number = Math.hypot(
    upward,
    16 * Math.sqrt(2 * g * (drop / 256)),
  );
  return upward >= 0 ? (upward + landing) / g : 2 * (drop / (landing - upward));
}
