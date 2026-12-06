import type * as THREE from "three";

import { restoreSceneRenderModeOnce } from "../render-modes/restoreSceneRenderModeOnce";

/**
 * A geometry incarnation shares one original public-disposal attempt.
 */
export function softBodyGeometryRetirement(
  geometry: THREE.BufferGeometry,
): () => void {
  return restoreSceneRenderModeOnce((): void => {
    geometry.dispose();
  });
}
