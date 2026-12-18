import type * as THREE from "three";

import type { ILeafFlutter } from "./ILeafFlutter";

/**
 * Read the leaf turn `AutoMovieRenderLeaves.prepare` bound to a mesh, or null.
 * The metadata is an internal typed handoff, as a formation's cycle is.
 */
export function readBoundLeafFlutter(object: THREE.Object3D): ILeafFlutter | null {
  const flutter: ILeafFlutter | undefined = object.userData.automovieLeafFlutter;
  return flutter ?? null;
}
