import * as THREE from "three";

import { isBufferAttribute } from "../three-kinds/isBufferAttribute";

/**
 * The backing array of a tightly packed, unnormalized attribute of `size`
 * components whose elements match Three's numeric accessors directly, else
 * null (e.g. interleaved, normalized, half-float, or custom-getter attributes)
 * so the caller reads through Three's accessors.
 */
export function readPackedSkinAttribute(
  attribute: THREE.BufferAttribute | THREE.InterleavedBufferAttribute,
  size: number,
): THREE.TypedArray | null {
  return isBufferAttribute(attribute) &&
    !(attribute instanceof THREE.Float16BufferAttribute) &&
    (attribute as { readonly isFloat16BufferAttribute?: unknown })
      .isFloat16BufferAttribute !== true &&
    attribute.getX === THREE.BufferAttribute.prototype.getX &&
    attribute.getY === THREE.BufferAttribute.prototype.getY &&
    attribute.getZ === THREE.BufferAttribute.prototype.getZ &&
    attribute.getW === THREE.BufferAttribute.prototype.getW &&
    !attribute.normalized &&
    attribute.itemSize === size
    ? attribute.array
    : null;
}
