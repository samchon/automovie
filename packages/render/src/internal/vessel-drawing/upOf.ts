import * as THREE from "three";

import { updateWorldPlacement } from "../scene-assembly/updateWorldPlacement";

/** Which way is up in the world, in the axes of an object that stands where it is drawn now. */
export function upOf(object: THREE.Object3D): THREE.Vector3 {
  updateWorldPlacement(object);
  const { elements }: THREE.Matrix4 = object.matrixWorld;
  // The height in the world grows along this row, whatever the scale of the object is.
  return new THREE.Vector3(elements[1], elements[5], elements[9]).normalize();
}
