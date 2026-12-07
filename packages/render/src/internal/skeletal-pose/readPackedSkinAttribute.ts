import * as THREE from "three";

import { isBufferAttribute } from "../three-kinds/isBufferAttribute";

/**
 * The backing array of a tightly packed, unnormalized attribute of `size`
 * components, else null so the caller reads through Three's accessors.
 */
export function readPackedSkinAttribute(
  attribute: THREE.BufferAttribute | THREE.InterleavedBufferAttribute,
  size: number,
): THREE.TypedArray | null {
  return isBufferAttribute(attribute) &&
    !attribute.normalized &&
    attribute.itemSize === size
    ? attribute.array
    : null;
}
