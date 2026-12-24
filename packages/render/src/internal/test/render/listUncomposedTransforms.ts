import * as THREE from "three";

/**
 * Name each node whose transform was written although its matrix is no longer
 * composed in each frame, so it would be drawn where it was before.
 */
export function listUncomposedTransforms(root: THREE.Object3D): string[] {
  const names: string[] = [];
  const composed: THREE.Matrix4 = new THREE.Matrix4();
  root.traverse((node: THREE.Object3D): void => {
    if (
      !node.matrixAutoUpdate &&
      !composed
        .compose(node.position, node.quaternion, node.scale)
        .equals(node.matrix)
    )
      names.push(node.name);
  });
  return names;
}
