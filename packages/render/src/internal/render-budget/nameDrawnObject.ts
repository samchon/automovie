import type * as THREE from "three";

import { readRenderInspectionPath } from "../inspection-identity/readRenderInspectionPath";

/**
 * Name an object by its inspection path in the scene. One that stands outside,
 * such as the square of a pass, is named by itself.
 */
export function nameDrawnObject(
  scene: THREE.Scene,
  object: THREE.Object3D,
): string {
  let top: THREE.Object3D = object;
  while (top.parent !== null && top !== scene) top = top.parent;
  return (
    (top === scene ? readRenderInspectionPath({ root: scene, object }) : object.name) ||
    object.type
  );
}
