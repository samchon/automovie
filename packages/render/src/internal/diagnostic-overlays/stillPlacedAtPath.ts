import * as THREE from "three";

import { readRenderInspectionPath } from "../inspection-identity/readRenderInspectionPath";

/** Whether the object is still the one the path resolves to in the scene. */
export function stillPlacedAtPath(
  scene: THREE.Scene,
  object: THREE.Object3D,
  path: string,
): boolean {
  for (
    let next: THREE.Object3D | null = object;
    next !== null;
    next = next.parent
  )
    if (next === scene)
      return (
        readRenderInspectionPath({ root: scene, object }) === path
      );
  return false;
}
