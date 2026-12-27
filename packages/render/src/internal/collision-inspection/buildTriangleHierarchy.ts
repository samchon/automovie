import { AutoMovieGeometryMeshQueryHierarchyOperations } from "@automovie/geometry";

import type { ICollisionTriangleSurface } from "./ICollisionTriangleSurface";
import type { IHierarchy } from "./IHierarchy";
import { triangleEntry } from "./triangleEntry";

/** Build the bounding hierarchy over a surface's triangles. */
export function buildTriangleHierarchy(
  surface: ICollisionTriangleSurface,
): IHierarchy {
  return AutoMovieGeometryMeshQueryHierarchyOperations.buildMeshQueryHierarchy(
    Array.from(
      { length: surface.triangles.length / 3 },
      (_: unknown, ordinal: number) => triangleEntry(surface, ordinal),
    ),
  );
}
