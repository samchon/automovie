import type * as THREE from "three";

/**
 * List the visible objects of a scene in the order of its tree.
 *
 * The stages of one drawing each look for a few of them, so the drawing walks
 * the tree once and hands every stage this list.
 */
export function listShownObjects(
  scene: THREE.Object3D,
): readonly THREE.Object3D[] {
  const shown: THREE.Object3D[] = [];
  scene.traverseVisible(
    (object: THREE.Object3D): void => void shown.push(object),
  );
  return shown;
}
