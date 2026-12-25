import type * as THREE from "three";

import { isAffineMatrix } from "../collision-inspection/isAffineMatrix";

/**
 * Only a finite, nonsingular affine world matrix preserves these
 * representations.
 */
export function finiteAffine(matrix: THREE.Matrix4): boolean {
  return isAffineMatrix(matrix) && matrix.determinant() !== 0;
}
