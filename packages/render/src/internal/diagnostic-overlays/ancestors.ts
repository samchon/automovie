import * as THREE from "three";

/** The object's ancestors, nearest first. */
export function ancestors(object: THREE.Object3D): THREE.Object3D[] {
  const parents: THREE.Object3D[] = [];
  for (
    let parent: THREE.Object3D | null = object.parent;
    parent !== null;
    parent = parent.parent
  )
    parents.push(parent);
  return parents;
}
