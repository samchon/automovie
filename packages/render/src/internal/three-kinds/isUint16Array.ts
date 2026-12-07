import type * as THREE from "three";

import "../scene-assembly/declareThreeTypeFlags";

/** Whether a typed array holds unsigned 16-bit integers. */
export function isUint16Array(array: THREE.TypedArray): array is Uint16Array {
  return array[Symbol.toStringTag] === "Uint16Array";
}
