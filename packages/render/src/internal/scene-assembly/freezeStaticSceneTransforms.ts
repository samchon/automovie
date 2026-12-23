import type * as THREE from "three";

/**
 * Compose the local matrix of every node below `root` once and stop composing
 * it in each frame, except for the nodes that a writer states as its own.
 *
 * Nothing here knows a kind of node. A writer that is not stated composes the
 * matrix itself after it wrote the transform, as every writer of this package
 * does, and world matrices still follow a moving ancestor.
 *
 * @param written The nodes whose transform is written without composing.
 */
export function freezeStaticSceneTransforms(
  root: THREE.Object3D,
  written: Iterable<THREE.Object3D> = [],
): void {
  const live: ReadonlySet<THREE.Object3D> = new Set(written);
  root.traverse((node: THREE.Object3D): void => {
    if (node === root || live.has(node)) return;
    node.updateMatrix();
    node.matrixAutoUpdate = false;
  });
  root.updateMatrixWorld(true);
}
