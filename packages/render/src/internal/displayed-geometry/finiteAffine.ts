import * as THREE from "three";

import "../skeletal-pose/createDualQuaternionSkinningShaderPatch";

/**
 * Only a finite, nonsingular affine world matrix preserves these
 * representations.
 */
export function finiteAffine(matrix: THREE.Matrix4): boolean {
  const e = matrix.elements;
  const determinant: number = matrix.determinant();
  return (
    e[3] === 0 && e[7] === 0 && e[11] === 0 && e[15] === 1 && determinant !== 0
  );
}
