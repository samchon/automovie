import * as THREE from "three";

/**
 * Name of the scene's direct child that holds the object.
 */
export function nodeOf(scene: THREE.Scene, object: THREE.Object3D): string {
  let current: THREE.Object3D = object;
  while (current.parent !== null && current.parent !== scene)
    current = current.parent;
  return current.name;
}
