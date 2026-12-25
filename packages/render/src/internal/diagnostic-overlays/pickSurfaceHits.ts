import type { IAutoMovieDetailedMeshRayHit } from "@automovie/interface";

import { DEPTH_ROUNDING } from "../camera-inspection/DEPTH_ROUNDING";
import type { IInspectionSurface } from "../collision-inspection/IInspectionSurface";
import { inspectionRayOptions } from "../collision-inspection/inspectionRayOptions";
import type { IInspectionFrameRay } from "./IInspectionFrameRay";

/** Collapse shared edges against the last retained travel on this mesh. */
export function pickSurfaceHits(
  surface: IInspectionSurface,
  ray: IInspectionFrameRay,
): IAutoMovieDetailedMeshRayHit[] {
  const hits: IAutoMovieDetailedMeshRayHit[] = surface.caster.allHits(
    ray.origin,
    ray.direction,
    ray.travel,
    0,
    inspectionRayOptions(surface.materials, surface.mirrored),
  );
  let retained: number = 0;
  for (const hit of hits) {
    if (
      retained > 0 &&
      hit.distance - hits[retained - 1]!.distance <=
        DEPTH_ROUNDING * Math.max(1, hit.distance)
    )
      continue;
    hits[retained++] = hit;
  }
  hits.length = retained;
  return hits;
}
