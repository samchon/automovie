import type * as THREE from "three";

/**
 * Read one channel of a vertex by the getters of the attribute, which decode
 * half floats and normalized integers. `getComponent` returns the raw word.
 */
export function readAttributeChannel(
  attribute: THREE.BufferAttribute | THREE.InterleavedBufferAttribute,
  vertex: number,
  channel: number,
): number {
  return channel === 0
    ? attribute.getX(vertex)
    : channel === 1
      ? attribute.getY(vertex)
      : channel === 2
        ? attribute.getZ(vertex)
        : attribute.getW(vertex);
}
