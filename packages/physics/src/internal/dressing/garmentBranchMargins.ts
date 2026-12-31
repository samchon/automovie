import type { AutoMovieGeometryGarment } from "@automovie/geometry";

/** Prepare the distance from each garment middle face to any additional wearer surface. */
export function garmentBranchMargins(
  clearance: number,
  thickness: ReturnType<typeof AutoMovieGeometryGarment.measureThickness>,
): { maximum: number; faces?: Float64Array } {
  if (!thickness.faces || thickness.maximum / 2 <= clearance)
    return { maximum: clearance };
  return {
    maximum: thickness.maximum / 2,
    faces: Float64Array.from(thickness.faces, (full) =>
      Math.max(clearance, full / 2),
    ),
  };
}
