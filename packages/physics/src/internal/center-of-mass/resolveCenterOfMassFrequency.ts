import {
  AutoMovieGeometryGravity,
  AutoMovieGeometryMath,
} from "@automovie/geometry";
const STANDARD_GRAVITY = AutoMovieGeometryGravity.STANDARD;

export function resolveCenterOfMassFrequency(
  length: number,
  gravity: number = STANDARD_GRAVITY,
): number {
  if (length <= 0 || gravity <= 0)
    throw new Error(
      `The inverted pendulum needs a positive length and gravity, got ${length} and ${gravity}`,
    );
  const ratio = gravity / length;
  // Fall back to separate square roots if the quotient overflows binary64.
  return ratio > 0 && !AutoMovieGeometryMath.overflowsBinary64(ratio)
    ? Math.sqrt(ratio)
    : Math.sqrt(gravity) / Math.sqrt(length);
}
