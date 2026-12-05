import type { IPosedSurface } from "./IPosedSurface";
import type { IDrawnEdges } from "./IDrawnEdges";
import { POSED_EDGES } from "./POSED_EDGES";
import { buildDrawnEdges } from "./buildDrawnEdges";

/** Read the first-seen edges of the nondegenerate posed triangles. */
export function readDrawnCollisionEdges(surface: IPosedSurface): IDrawnEdges {
  return surface[POSED_EDGES]?.() ?? buildDrawnEdges(surface.triangles);
}
