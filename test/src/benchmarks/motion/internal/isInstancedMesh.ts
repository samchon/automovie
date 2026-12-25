import type * as THREE from "three";

/** Whether an object draws many instances, told without the class of either version's three. */
export function isInstancedMesh(
  object: THREE.Object3D,
): object is THREE.InstancedMesh {
  return "isInstancedMesh" in object && object.isInstancedMesh === true;
}
