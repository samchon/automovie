import type {
  IAutoMovieMeshRayHit,
  IAutoMovieMeshRayQueryOptions,
} from "@automovie/interface";

import type { IInspectionSurface } from "../collision-inspection/IInspectionSurface";
import { inspectionRayOptions } from "../collision-inspection/inspectionRayOptions";
import type { IInspectionFrameRay } from "../diagnostic-overlays/IInspectionFrameRay";

/**
 * The nearest triangle of a surface the frame draws along a ray within
 * `maximum` metres of travel, passing triangles their material culls from the
 * ray's side, such as a one-sided wall seen from behind.
 */
export function drawnHit(
  surface: IInspectionSurface,
  ray: IInspectionFrameRay,
  maximum: number,
  options: IAutoMovieMeshRayQueryOptions = inspectionRayOptions(
    surface.materials,
    surface.mirrored,
  ),
): IAutoMovieMeshRayHit | null {
  return surface.caster.nearestHit(
    ray.origin,
    ray.direction,
    maximum,
    0,
    options,
  );
}
