import { AutoMovieEngineGeometry } from "@automovie/engine";
import type { IAutoMovieSpatialQueryEntry } from "@automovie/interface";
import * as THREE from "three";
import type { IPosedSurface } from "./IPosedSurface";
import type { ITriangleHierarchy } from "./ITriangleHierarchy";
import { queryEntry } from "./queryEntry";

export function buildTriangleHierarchy(
  surface: Pick<IPosedSurface, "values" | "triangles">,
): ITriangleHierarchy {
  const entries: IAutoMovieSpatialQueryEntry[] = Array.from(
    { length: surface.triangles.length / 3 },
    (_: unknown, ordinal: number): IAutoMovieSpatialQueryEntry =>
      triangleEntry(surface, ordinal),
  );
  return AutoMovieEngineGeometry.buildMeshQueryHierarchy(entries);
}

function triangleEntry(
  { values, triangles }: Pick<IPosedSurface, "values" | "triangles">,
  ordinal: number,
): IAutoMovieSpatialQueryEntry {
  const i: number = ordinal * 3;
  const a: THREE.Vector3 = values[triangles[i]!]!;
  const b: THREE.Vector3 = values[triangles[i + 1]!]!;
  const c: THREE.Vector3 = values[triangles[i + 2]!]!;
  return queryEntry(
    ordinal,
    [Math.min(a.x, b.x, c.x), Math.min(a.y, b.y, c.y), Math.min(a.z, b.z, c.z)],
    [Math.max(a.x, b.x, c.x), Math.max(a.y, b.y, c.y), Math.max(a.z, b.z, c.z)],
  );
}
