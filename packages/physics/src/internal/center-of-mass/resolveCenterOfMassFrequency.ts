import { AutoMovieGeometryGravity } from "@automovie/geometry";
const STANDARD_GRAVITY = AutoMovieGeometryGravity.STANDARD;

export function resolveCenterOfMassFrequency(
  length: number,
  gravity: number = STANDARD_GRAVITY,
): number {
  if (!Number.isFinite(length) || !Number.isFinite(gravity) || length <= 0 || gravity <= 0)
    throw new Error(
      `The inverted pendulum needs a positive length and gravity, got ${length} and ${gravity}`,
    );
  const ratio = gravity / length;
  return ratio > 0 && Number.isFinite(ratio)
    ? Math.sqrt(ratio)
    : Math.sqrt(gravity) / Math.sqrt(length);
}
