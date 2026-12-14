import { AutoMovieCoreSolidVector as V } from "@automovie/core";
import type { AutoMovieVector3Tuple as Point } from "@automovie/interface";

import type { IMetaballProbe } from "./IMetaballProbe";
import type { IMetaballSurface } from "./IMetaballSurface";

/**
 * Use each face centroid with its area, or systematic midpoint resampling
 * of the cumulative area when the face count exceeds the sample budget.
 * Cap offsets at half the next crossing so probes stay on the same side.
 */
export function sampleMetaballSurface(
  surface: IMetaballSurface,
  tolerance: number,
  limit: number,
): IMetaballProbe[] {
  const samples: IMetaballProbe[] = [];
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
    const inward: Point = V.scale(face.normal, -1);
    const thickness: number = surface.ray(face, inward);
    if (!Number.isFinite(thickness)) throw new RangeError("Unresolved inward ray.");
    const clearance: number = surface.ray(face, face.normal);
    samples.push({
      face, weight, thickness,
      alignment: Math.min(1, tolerance / thickness),
      inside: V.add(face.centroid, V.scale(inward, Math.min(tolerance, thickness / 2))),
      outside: V.add(face.centroid, V.scale(face.normal, Math.min(tolerance, clearance / 2))),
    });
  }
  return samples;
}
