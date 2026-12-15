import type * as THREE from "three";

import { readSparseMorphLayout } from "../scene-assembly/readSparseMorphLayout";
import { isMesh } from "../three-kinds/isMesh";

/** Whether a mesh draws CSR sparse GPU morph targets. */
export function readSparseMorphMesh(object: THREE.Object3D): boolean {
  return (
    object.userData.automovieSparseMorph === true ||
    (isMesh(object) && readSparseMorphLayout(object.geometry) !== undefined)
  );
}
