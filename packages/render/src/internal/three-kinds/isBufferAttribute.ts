import type * as THREE from "three";

import "../scene-assembly/declareThreeTypeFlags";

/** Whether a geometry attribute owns its own array. */
export function isBufferAttribute(
  attribute: THREE.BufferAttribute | THREE.InterleavedBufferAttribute,
): attribute is THREE.BufferAttribute {
  return attribute.isBufferAttribute === true;
}
