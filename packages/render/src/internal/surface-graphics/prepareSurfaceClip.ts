import { AutoMovieGeometryMeshQueryHierarchyOperations } from "@automovie/geometry";

import type { ISurfaceClip } from "./ISurfaceClip";
import type { ISurfaceOutlineCell } from "./ISurfaceOutlineCell";

/** Index the projected cells once for all graphic layers and keys. */
export function prepareSurfaceClip(cells: readonly ISurfaceOutlineCell[]): ISurfaceClip {
  const entries: ISurfaceClip.IEntry[] = cells.map(
    ({ a, b, c }, index): ISurfaceClip.IEntry => {
      const low: number[] = [Math.min(a.x, b.x, c.x), 0, Math.min(a.y, b.y, c.y)];
      const high: number[] = [Math.max(a.x, b.x, c.x), 0, Math.max(a.y, b.y, c.y)];
      return {
        low,
        high,
        centre: [low[0]! / 2 + high[0]! / 2, 0, low[2]! / 2 + high[2]! / 2],
        index,
      };
    },
  );
  return {
    cells,
    tree: AutoMovieGeometryMeshQueryHierarchyOperations.buildMeshQueryHierarchy(entries),
  };
}
