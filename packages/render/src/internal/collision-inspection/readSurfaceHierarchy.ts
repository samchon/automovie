import type { IHierarchy } from "./IHierarchy";
import type { IPosedSurface } from "./IPosedSurface";
import { POSED_TRIANGLES } from "./POSED_TRIANGLES";
import { buildTriangleHierarchy } from "./buildTriangleHierarchy";

/** Read the hierarchy that a posed surface keeps, or build one for a surface that keeps none. */
export function readSurfaceHierarchy(surface: IPosedSurface): IHierarchy {
  return surface[POSED_TRIANGLES]?.() ?? buildTriangleHierarchy(surface);
}
