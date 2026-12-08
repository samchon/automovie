import type { IAutoMovieMeshRayHit } from "@automovie/interface";

import type { IInspectionSurface } from "../collision-inspection/IInspectionSurface";
import { isInspectionTriangleDrawn } from "../collision-inspection/isInspectionTriangleDrawn";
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
): IAutoMovieMeshRayHit | null {
  let excluded: Set<number> | null = null;
  for (;;) {
    const hit: IAutoMovieMeshRayHit | null = surface.caster.nearestHit(
      ray.origin,
      ray.direction,
      maximum,
      0,
      excluded === null ? undefined : { excludedTriangles: excluded },
    );
    if (
      hit === null ||
      isInspectionTriangleDrawn(surface, hit.triangle, ray.direction)
    )
      return hit;
    (excluded ??= new Set<number>()).add(hit.triangle);
  }
}
