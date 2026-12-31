import { AutoMovieGeometrySeparationOperations } from "@automovie/geometry";

import { shiftGapProjection } from "./shiftGapProjection";

/** Round the signed projection minus a shift once, including its nearest value. */
export function readShiftedGap(
  gap: AutoMovieGeometrySeparationOperations.ISeparationGap,
  shift: number,
  correction: number = 0,
): { near: number; far: number; distance: number } {
  const shifted = shiftGapProjection(gap, shift, correction);
  // Negate a negative root first so Geometry rounds a difference of
  // magnitudes accurately even if almost every leading bit cancels.
  const out = { near: 0, far: 0, distance: 0 };
  AutoMovieGeometrySeparationOperations.roundSeparationGrid({
    grid: NO_WITNESSES,
    scale: shifted.scale,
    denominator: shifted.denominator,
    squared: shifted.squared,
    radius: shifted.interior ? -shifted.radius : shifted.radius,
  }, out, Infinity);
  if (gap.interior) {
    const lower: number = -out.far;
    out.far = -out.near;
    out.near = lower;
    out.distance = -out.distance;
  }
  return out;
}

/** Geometry reads the point grid only when witnesses are requested. */
const NO_WITNESSES: bigint[] = [];
