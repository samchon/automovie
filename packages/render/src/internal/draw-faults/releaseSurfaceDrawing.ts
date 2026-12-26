import type * as THREE from "three";

import { DIRECT_DRAWINGS } from "./DIRECT_DRAWINGS";

/** End the preceding standalone draw in constant time, even after transfers. */
export function releaseSurfaceDrawing(scene: THREE.Scene): void {
  const previous = DIRECT_DRAWINGS.get(scene);
  if (!previous) return;
  previous.active = false;
  DIRECT_DRAWINGS.delete(scene);
}
