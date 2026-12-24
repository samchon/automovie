import type * as THREE from "three";

/** Whether an object is a root or stands anywhere below it. */
export function isPlacedUnder(
  object: THREE.Object3D,
  root: THREE.Object3D,
): boolean {
  for (
    let ancestor: THREE.Object3D | null = object;
    ancestor !== null;
    ancestor = ancestor.parent
  )
    if (ancestor === root) return true;
  return false;
}
