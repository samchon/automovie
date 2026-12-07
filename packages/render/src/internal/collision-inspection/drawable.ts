import type { Matrix4 } from "three";

import { isAffineMatrix } from "./isAffineMatrix";

/**
 * Whether a matrix can be drawn: affine and finite, and invertible for a
 * camera.
 */
export function drawable(matrix: Matrix4, isCamera: boolean): boolean {
  const determinant: number = isCamera ? matrix.determinant() : 1;
  return isAffineMatrix(matrix) && determinant !== 0;
}
