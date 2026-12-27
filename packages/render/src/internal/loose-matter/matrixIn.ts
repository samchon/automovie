import * as THREE from "three";

/** What turns the axes of a node into those of an object above it. */
export function matrixIn(
  object: THREE.Object3D,
  node: THREE.Object3D,
): THREE.Matrix4 {
  const out: THREE.Matrix4 = new THREE.Matrix4();
  for (let at: THREE.Object3D = node; at !== object; at = at.parent!) {
    if (at.matrixAutoUpdate) at.updateMatrix();
    out.premultiply(at.matrix);
  }
  return out;
}
