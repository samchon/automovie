import type { Matrix4 } from "three";

/**
 * Whether a matrix is affine: its bottom row is exactly (0, 0, 0, 1). The
 * other twelve elements are not read.
 */
export function isAffineMatrix(matrix: Matrix4): boolean {
  const elements: number[] = matrix.elements;
  return (
    elements[3] === 0 &&
    elements[7] === 0 &&
    elements[11] === 0 &&
    elements[15] === 1
  );
}
