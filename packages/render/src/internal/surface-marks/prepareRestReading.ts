import type * as THREE from "three";

import { invalidateSkinnedPose } from "../skeletal-pose/invalidateSkinnedPose";
import { isMesh } from "../three-kinds/isMesh";

/**
 * Note how the nodes below an object stand now, and return what lets a reader see them so
 * again. Afterwards they stand as they stood before that reading.
 */
export function prepareRestReading(
  object: THREE.Object3D,
): <T>(read: () => T) => T {
  const rest: readonly (() => void)[] = noteNodes(object);
  return (read) => {
    const now: readonly (() => void)[] = noteNodes(object);
    for (const put of rest) put();
    object.updateWorldMatrix(true, true);
    invalidateSkinnedPose(object);
    try {
      return read();
    } finally {
      for (const put of now) put();
      object.updateWorldMatrix(true, true);
      invalidateSkinnedPose(object);
    }
  };
}

/** What puts each node below an object back to where it stands now. */
function noteNodes(object: THREE.Object3D): readonly (() => void)[] {
  const notes: (() => void)[] = [];
  object.traverse((node): void => {
    if (node === object) return;
    const position: THREE.Vector3 = node.position.clone();
    const rotation: THREE.Quaternion = node.quaternion.clone();
    const scale: THREE.Vector3 = node.scale.clone();
    const matrix: THREE.Matrix4 = node.matrix.clone();
    const weights: readonly number[] = isMesh(node) ? [...(node.morphTargetInfluences ?? [])] : [];
    notes.push((): void => {
      node.position.copy(position);
      node.quaternion.copy(rotation);
      node.scale.copy(scale);
      node.matrix.copy(matrix);
      if (isMesh(node))
        for (const [target, weight] of weights.entries())
          node.morphTargetInfluences![target] = weight;
    });
  });
  return notes;
}
