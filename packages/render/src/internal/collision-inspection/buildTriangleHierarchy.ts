import { AutoMovieGeometryMeshQueryHierarchyOperations } from "@automovie/geometry";
import type { IAutoMovieSpatialQueryEntry } from "@automovie/interface";

import type { IPosedSurface } from "./IPosedSurface";
import type { ITriangleHierarchy } from "./ITriangleHierarchy";
import { triangleEntry } from "./triangleEntry";

export function buildTriangleHierarchy(
  surface: Pick<IPosedSurface, "values" | "triangles">,
): ITriangleHierarchy {
  const entries: IAutoMovieSpatialQueryEntry[] = Array.from(
    { length: surface.triangles.length / 3 },
    (_: unknown, ordinal: number): IAutoMovieSpatialQueryEntry =>
      triangleEntry(surface, ordinal),
  );
  return AutoMovieGeometryMeshQueryHierarchyOperations.buildMeshQueryHierarchy(entries);
}
