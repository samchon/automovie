import type { IPosedSurface } from "./IPosedSurface";
import { POSED_COMPONENTS } from "./POSED_COMPONENTS";
import { buildSurfaceComponents } from "./buildSurfaceComponents";

/** Read one representative vertex per connected component of the posed triangles. */
export function readSurfaceComponents(surface: IPosedSurface): Uint32Array {
  return (
    surface[POSED_COMPONENTS]?.() ??
    buildSurfaceComponents(surface.triangles, surface.values.length)
  );
}
