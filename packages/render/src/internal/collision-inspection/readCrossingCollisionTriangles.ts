import { AutoMovieGeometryMeshQueryHierarchyOperations } from "@automovie/geometry";
import type { IAutoMovieSpatialQueryEntry } from "@automovie/interface";
import * as THREE from "three";

import type { IPosedSurface } from "./IPosedSurface";
import { POSED_TRIANGLES } from "./POSED_TRIANGLES";
import { buildTriangleHierarchy } from "./buildTriangleHierarchy";
import { queryEntry } from "./queryEntry";

/** Borrow the drawn triangles whose boxes overlap a padded segment box. */
export function readCrossingCollisionTriangles(
  surface: IPosedSurface,
  start: THREE.Vector3,
  end: THREE.Vector3,
  padding: number,
): readonly IAutoMovieSpatialQueryEntry[] {
  const bounds: IAutoMovieSpatialQueryEntry = queryEntry(
    0,
    [
      Math.min(start.x, end.x) - padding,
      Math.min(start.y, end.y) - padding,
      Math.min(start.z, end.z) - padding,
    ],
    [
      Math.max(start.x, end.x) + padding,
      Math.max(start.y, end.y) + padding,
      Math.max(start.z, end.z) + padding,
    ],
  );
  // One cell retains the submitted triangle order after box screening.
  return AutoMovieGeometryMeshQueryHierarchyOperations.collectSpatialQueryCandidates(
    surface[POSED_TRIANGLES]?.() ?? buildTriangleHierarchy(surface),
    bounds,
    Infinity,
    "overlap",
  );
}
