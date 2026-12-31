import type { AutoMovieGeometrySeparationOperations } from "@automovie/geometry";

import { readShiftedGap } from "./readShiftedGap";

/** Subtract the reported distance on the exact projection grid before rounding the remainder. */
export function readGapResidual(
  gap: AutoMovieGeometrySeparationOperations.ISeparationGap,
  distance: number,
): { near: number; far: number } {
  const { near, far } = readShiftedGap(gap, distance);
  return { near, far };
}
