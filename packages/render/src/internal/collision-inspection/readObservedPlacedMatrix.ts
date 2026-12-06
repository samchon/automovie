import type { Matrix4, Object3D } from "three";

import { readPlacedMatrix } from "../draw-session/readPlacedMatrix";

/**
 * The displayed world matrix of a node beneath `scene`, as the host settled it,
 * or undefined when the node is elsewhere or its matrix is not affine, read
 * once per node of an observation.
 *
 * @param scene The observed scene root.
 * @param matrices The observation's reads, by node.
 * @param object The node.
 * @returns Its displayed world matrix, or undefined.
 */
export function readObservedPlacedMatrix(
  scene: Object3D,
  matrices: Map<Object3D, Matrix4 | undefined>,
  object: Object3D,
): Matrix4 | undefined {
  if (matrices.has(object)) return matrices.get(object);
  // The host settled every world matrix before observing, so the displayed
  // matrix is read as drawn instead of being recomposed from locals.
  const matrix: Matrix4 | undefined = readPlacedMatrix(scene, object);
  matrices.set(object, matrix);
  return matrix;
}
