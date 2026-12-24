import { AutoMovieGeometryMeshQueryHierarchyOperations } from "@automovie/geometry";
import type { IAutoMovieSpatialQueryEntry } from "@automovie/interface";
import type * as THREE from "three";

import type { IPosedSurface } from "./IPosedSurface";
import type { ITriangleHierarchy } from "./ITriangleHierarchy";

export function buildTriangleHierarchy(
  surface: Pick<IPosedSurface, "values" | "triangles">,
): ITriangleHierarchy {
  const { values, triangles } = surface;
  const count: number = triangles.length / 3;
  const entries: IAutoMovieSpatialQueryEntry[] = new Array<IAutoMovieSpatialQueryEntry>(
    count,
  );
  for (let ordinal: number = 0; ordinal < count; ++ordinal) {
    const i: number = ordinal * 3;
    const a: THREE.Vector3 = values[triangles[i]!]!;
    const b: THREE.Vector3 = values[triangles[i + 1]!]!;
    const c: THREE.Vector3 = values[triangles[i + 2]!]!;
    const minX: number = Math.min(a.x, b.x, c.x);
    const minY: number = Math.min(a.y, b.y, c.y);
    const minZ: number = Math.min(a.z, b.z, c.z);
    const maxX: number = Math.max(a.x, b.x, c.x);
    const maxY: number = Math.max(a.y, b.y, c.y);
    const maxZ: number = Math.max(a.z, b.z, c.z);
    entries[ordinal] = {
      ordinal,
      low: [minX, minY, minZ],
      high: [maxX, maxY, maxZ],
      centre: [minX / 2 + maxX / 2, minY / 2 + maxY / 2, minZ / 2 + maxZ / 2],
    };
  }
  return AutoMovieGeometryMeshQueryHierarchyOperations.buildMeshQueryHierarchy(
    entries,
  );
}
