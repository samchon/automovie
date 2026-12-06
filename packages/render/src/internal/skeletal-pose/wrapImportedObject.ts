import * as THREE from "three";

/** Wrap a caller's imported object in a root group of its own. */
export function wrapImportedObject(object: THREE.Object3D): THREE.Group {
  const group: THREE.Group<THREE.Object3DEventMap> = new THREE.Group();
  group.name = object.name === "" ? "imported" : `${object.name}:runtime`;
  group.add(object);
  return group;
}
