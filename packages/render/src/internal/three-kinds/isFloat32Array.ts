import type * as THREE from "three";

import "../scene-assembly/declareThreeTypeFlags";

/** Whether a typed array holds 32-bit floats. */
export function isFloat32Array(
  array: THREE.TypedArray,
): array is Float32Array {
  return array[Symbol.toStringTag] === "Float32Array";
}
