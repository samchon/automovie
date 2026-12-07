import * as THREE from "three";

/** Whether the object still has exactly the given ancestors, nearest first. */
export function sameAncestors(
  object: THREE.Object3D,
  parents: readonly THREE.Object3D[],
): boolean {
  let parent: THREE.Object3D | null = object.parent;
  for (const expected of parents) {
    if (parent !== expected) return false;
    parent = parent.parent;
  }
  return parent === null;
}
