import type * as THREE from "three";

import "../scene-assembly/declareThreeTypeFlags";

/** Whether a geometry attribute reads an interleaved buffer. */
export function isInterleavedBufferAttribute(
  attribute: THREE.BufferAttribute | THREE.InterleavedBufferAttribute,
): attribute is THREE.InterleavedBufferAttribute {
  return attribute.isInterleavedBufferAttribute === true;
}
