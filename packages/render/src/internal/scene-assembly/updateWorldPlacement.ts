import type * as THREE from "three";

/**
 * Bring the world matrix of an object, and of everything it hangs from, to
 * where they stand now.
 *
 * `Object3D.updateWorldMatrix` of three.js recomputes a world matrix only when
 * its own node is marked as changed, and it does not tell a child that a parent
 * was. A node that composes no matrix of its own would stay at its old place
 * under a parent that moved, and so would one whose owner wrote its matrix
 * without the mark. Here every matrix on the way is computed.
 *
 * A mark that was set stays when the children are not updated, because they
 * still wait for it. When they are, they go through `updateMatrixWorld`, the
 * only one of the two that gives a skinned mesh its bind matrix again.
 *
 * @param object Camera, mesh or group to read afterwards.
 * @param descendants Whether everything below the object follows as well.
 */
export function updateWorldPlacement(
  object: THREE.Object3D,
  descendants: boolean = false,
): void {
  if (object.parent !== null) updateWorldPlacement(object.parent);
  if (descendants) {
    object.updateMatrixWorld(true);
    return;
  }
  const marked: boolean = object.matrixWorldNeedsUpdate;
  object.updateWorldMatrix(false, false, true);
  if (marked) object.matrixWorldNeedsUpdate = true;
}
