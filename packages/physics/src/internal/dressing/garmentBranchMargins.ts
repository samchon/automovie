import type { AutoMovieGeometryGarment } from "@automovie/geometry";

import { upperHalf } from "../clearance/upperHalf";

/** Prepare the distance from each garment middle face to any additional wearer surface. */
export function garmentBranchMargins(
  clearance: number,
  thickness: ReturnType<typeof AutoMovieGeometryGarment.measureThickness>,
): { maximum: number; faces?: Float64Array } {
  const halfMaximum: number = upperHalf(thickness.maximum);
  if (!thickness.faces || halfMaximum <= clearance)
    return { maximum: clearance };
  return {
    maximum: halfMaximum,
    faces: Float64Array.from(thickness.faces, (full) =>
      Math.max(clearance, upperHalf(full)),
    ),
  };
}
