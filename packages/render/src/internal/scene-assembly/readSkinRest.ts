import type * as THREE from "three";

import type { ISkinRest } from "./ISkinRest";

/** Read a geometry's influences beyond four in a vertex, if it has any. */
export function readSkinRest(
  geometry: THREE.BufferGeometry,
): ISkinRest | undefined {
  return geometry.userData.automovieSkinRest as ISkinRest | undefined;
}
