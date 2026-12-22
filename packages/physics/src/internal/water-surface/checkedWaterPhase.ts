import { AutoMovieGeometryMath } from "@automovie/geometry";

/**
 * Return a water wave phase unchanged, or throw when own phase arithmetic
 * overflowed or produced an unrepresentable value.
 *
 * @throws RangeError If the phase overflowed or became NaN from opposing
 *   overflows.
 */
export function checkedWaterPhase(angle: number): number {
  // A far point or late time overflows the accumulated phase, and opposing
  // overflows in `kx * x + kz * z` leave NaN.
  if (
    (angle >= 0 || angle < 0) &&
    !AutoMovieGeometryMath.overflowsBinary64(angle)
  )
    return angle;
  throw new RangeError("The water wave phase is unrepresentable.");
}
