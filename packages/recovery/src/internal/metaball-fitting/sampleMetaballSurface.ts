import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IMetaballProbe } from "./IMetaballProbe";
import type { IMetaballSampling } from "./IMetaballSampling";
import type { IMetaballSurface } from "./IMetaballSurface";

/**
 * Use each face centroid with its area, or systematic midpoint resampling
 * of the cumulative area when the face count exceeds the sample budget.
 * Cap offsets at half the next crossing so probes stay on the same side.
 * A face with no wall behind it, as beside a hole, has no thickness and is
 * skipped; the other probes share its weight.
 */
export function sampleMetaballSurface(
  surface: IMetaballSurface,
  tolerance: number,
  limit: number,
): IMetaballSampling {
  const probes: IMetaballProbe[] = [];
  let skipped: number = 0;
  let stratum: number = 0;
  let cumulative: number = 0;
  for (const face of surface.faces) {
    let weight: number = face.area / surface.area;
    if (surface.faces.length > limit) {
      cumulative += weight;
      const end: number = Math.min(limit, Math.floor(cumulative * limit + 0.5));
      weight = (end - stratum) / limit;
      stratum = end;
      if (!weight) continue;
    }
    const centroid: AutoMovieVector3Tuple = face.centroid;
    const normal: AutoMovieVector3Tuple = face.normal;
    const inward: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.scale(normal, -1);
    const thickness: number = surface.ray(face, inward);
    // Ray query returns Infinity when no opposite surface hit exists.
    if (thickness === Infinity) {
      skipped += weight;
      continue;
    }
    const clearance: number = surface.ray(face, normal);
    probes.push({
      centroid,
      normal,
      weight,
      thickness,
      inside: AutoMovieGeometrySolidVector.add(
        centroid,
        AutoMovieGeometrySolidVector.scale(inward, Math.min(tolerance, thickness / 2)),
      ),
      outside: AutoMovieGeometrySolidVector.add(
        centroid,
        AutoMovieGeometrySolidVector.scale(normal, Math.min(tolerance, clearance / 2)),
      ),
    });
  }
  if (skipped > 0) {
    const total: number = probes.reduce(
      (sum: number, { weight }: IMetaballProbe): number => sum + weight,
      0,
    );
    for (const probe of probes) probe.weight /= total;
  }
  return { probes, skipped };
}
