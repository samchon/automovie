import type { IHierarchy } from "./IHierarchy";
import type { IPosedSurface } from "./IPosedSurface";
import { POSED_TRIANGLES } from "./POSED_TRIANGLES";
import { buildTriangleHierarchy } from "./buildTriangleHierarchy";

const BUILT: WeakMap<IPosedSurface, IHierarchy> = new WeakMap();

/** Read the hierarchy a surface keeps, or build it once for one that keeps none. */
export function readSurfaceHierarchy(surface: IPosedSurface): IHierarchy {
  const kept: IHierarchy | undefined =
    surface[POSED_TRIANGLES]?.() ?? BUILT.get(surface);
  if (kept !== undefined) return kept;
  const hierarchy: IHierarchy = buildTriangleHierarchy(surface);
  BUILT.set(surface, hierarchy);
  return hierarchy;
}
