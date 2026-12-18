import type {
  IAutoMovieDetailedMeshRayHit,
  IAutoMovieDrawnSurfacePoint,
} from "@automovie/interface";

import type { IDrawnMaterialRange } from "../camera-inspection/IDrawnMaterialRange";
import type { IInspectionSurface } from "../collision-inspection/IInspectionSurface";
import { digestSurfaceTopology } from "../collision-inspection/digestSurfaceTopology";

/** State a ray hit as a point of the surface it hit. */
export function readSurfacePoint(
  surface: IInspectionSurface,
  hit: Pick<IAutoMovieDetailedMeshRayHit, "triangle" | "barycentric">,
): IAutoMovieDrawnSurfacePoint {
  return {
    path: surface.path,
    topology: digestSurfaceTopology(surface.object.geometry),
    corner: cornerOf(surface.ranges, hit.triangle),
    barycentric: [...hit.barycentric],
  };
}

/** The stored position of a snapshot triangle's first corner. */
function cornerOf(
  ranges: readonly IDrawnMaterialRange[],
  triangle: number,
): number {
  let before: number = 0;
  for (const { start, end } of ranges) {
    const count: number = Math.floor((end - start) / 3);
    if (triangle < before + count) return start + 3 * (triangle - before);
    before += count;
  }
  throw new Error(`Triangle ${triangle} is outside the ${before} drawn ones`);
}
