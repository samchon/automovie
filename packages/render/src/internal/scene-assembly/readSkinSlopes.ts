import type * as THREE from "three";

import type { ISkinSlopes } from "./ISkinSlopes";

/** Read how the weights of a geometry's skin change along it, if they do. */
export function readSkinSlopes(
  geometry: THREE.BufferGeometry,
): ISkinSlopes | undefined {
  return geometry.userData.automovieSkinSlopes as ISkinSlopes | undefined;
}
