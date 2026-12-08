import * as THREE from "three";

import { isAffineMatrix } from "../collision-inspection/isAffineMatrix";

/**
 * The object's settled world matrix when it is under `scene` and affine,
 * otherwise undefined.
 *
 * @param scene The scene root.
 * @param object The object.
 * @returns Its world matrix, or undefined.
 */
export function readPlacedMatrix(
  scene: THREE.Object3D,
  object: THREE.Object3D,
): THREE.Matrix4 | undefined {
  for (
    let parent: THREE.Object3D | null = object;
    parent !== null;
    parent = parent.parent
  )
    if (parent === scene)
      return isAffineMatrix(object.matrixWorld)
        ? object.matrixWorld
        : undefined;
  return undefined;
}
