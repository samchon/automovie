import * as THREE from "three";

import { isInterleavedBufferAttribute } from "../three-kinds/isInterleavedBufferAttribute";

/**
 * An attribute's version; an interleaved one reports its buffer's.
 */
export function readSkinAttributeVersion(
  attribute: THREE.BufferAttribute | THREE.InterleavedBufferAttribute,
): number {
  return isInterleavedBufferAttribute(attribute)
    ? attribute.data.version
    : attribute.version;
}
