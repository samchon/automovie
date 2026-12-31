import * as THREE from "three";

/**
 * Authored occurrence address or name of the scene's direct child that holds
 * the object.
 */
export function nodeOf(scene: THREE.Scene, object: THREE.Object3D): string {
  let current: THREE.Object3D = object;
  while (current.parent !== null && current.parent !== scene) {
    const instancePath: unknown = current.userData.automovieInstancePath;
    if (typeof instancePath === "string" && instancePath !== "")
      return instancePath;
    current = current.parent;
  }
  const directPath: unknown = current.userData.automovieInstancePath;
  if (typeof directPath === "string" && directPath !== "") return directPath;
  return current.name;
}
