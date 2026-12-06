import * as THREE from "three";

/** The bounds and skin readers can sample these attributes without user hooks. */
export function hasStockCameraAttribute(
  attribute: THREE.BufferAttribute | THREE.InterleavedBufferAttribute | undefined,
): boolean {
  return (
    attribute !== undefined &&
    attribute.getX === THREE.BufferAttribute.prototype.getX &&
    attribute.getY === THREE.BufferAttribute.prototype.getY &&
    attribute.getZ === THREE.BufferAttribute.prototype.getZ &&
    attribute.getW === THREE.BufferAttribute.prototype.getW &&
    Object.getOwnPropertyDescriptor(attribute, "array")?.get === undefined
  );
}
