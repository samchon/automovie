import { AutoMovieGeometryPlanarGeometry } from "@automovie/geometry";

import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";

/** Test a water probe in the carrier's horizontal axes, before wave displacement.
 * Both shorelines belong to the water, as in Geometry's water query.
 */
export function inFluidOutline(
  volume: NonNullable<AutoMoviePhysicsInfluencePreparing.ILaw.IFluid["volume"]>,
  frame: Float64Array,
  x: number,
  y: number,
  z: number,
): boolean {
  const { outline, holes } = volume;
  if (outline === undefined && !holes?.length) return true;
  const dx = x - frame[0];
  const dy = y - frame[1];
  const dz = z - frame[2];
  const point = {
    x: dx * frame[3] + dy * frame[6] + dz * frame[9],
    y: dx * frame[5] + dy * frame[8] + dz * frame[11],
  };
  if (outline && AutoMovieGeometryPlanarGeometry.placeInRing(point, outline) < 0)
    return false;
  if (holes)
    for (const hole of holes)
      if (AutoMovieGeometryPlanarGeometry.placeInRing(point, hole) > 0) return false;
  return true;
}
