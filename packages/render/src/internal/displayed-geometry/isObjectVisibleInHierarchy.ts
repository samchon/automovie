import type { Object3D } from "three";

/** A hidden object or ancestor suppresses the entire displayed branch. */
export function isObjectVisibleInHierarchy(object: Object3D): boolean {
  for (
    let current: Object3D | null = object;
    current !== null;
    current = current.parent
  )
    if (!current.visible) return false;
  return true;
}
