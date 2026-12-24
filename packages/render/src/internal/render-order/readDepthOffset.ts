import type * as THREE from "three";

import { DEPTH_OFFSET_KEY } from "./DEPTH_OFFSET_KEY";

/** The metres that an object is ordered farther away than it lies. */
export function readDepthOffset(object: THREE.Object3D): number {
  const metres: unknown = object.userData[DEPTH_OFFSET_KEY];
  return typeof metres === "number" ? metres : 0;
}
