import type { IAutoMovieSubjectBox } from "@automovie/interface";
import * as THREE from "three";

/**
 * Enclose an affinely placed local box by its eight transformed corners.
 * Parameter local: A box in the matrix's source space.
 * Parameter matrix: The placement.
 * Returns: The world box.
 */
export function readCollisionWorldBox(
  local: THREE.Box3,
  matrix: THREE.Matrix4,
): IAutoMovieSubjectBox {
  const box: THREE.Box3 = local.clone().applyMatrix4(matrix);
  return {
    min: { x: box.min.x, y: box.min.y, z: box.min.z },
    max: { x: box.max.x, y: box.max.y, z: box.max.z },
  };
}
