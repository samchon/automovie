import type * as THREE from "three";

/**
 * Reverse every triangle of an owned geometry in place.
 *
 * Indexed geometry swaps the last two indices of each triangle; non-indexed
 * geometry swaps those vertices in every attribute.
 *
 * @param geometry The owned geometry to rewind.
 */
export function reverseWinding(geometry: THREE.BufferGeometry): void {
  const index: THREE.BufferAttribute | null = geometry.index;
  if (index !== null) {
    for (let start: number = 0; start + 2 < index.count; start += 3) {
      const second: number = index.getX(start + 1);
      index.setX(start + 1, index.getX(start + 2));
      index.setX(start + 2, second);
    }
    index.needsUpdate = true;
    return;
  }
  for (const attribute of Object.values(geometry.attributes)) {
    for (let start: number = 0; start + 2 < attribute.count; start += 3)
      for (let channel: number = 0; channel < attribute.itemSize; ++channel) {
        const second: number = attribute.getComponent(start + 1, channel);
        attribute.setComponent(
          start + 1,
          channel,
          attribute.getComponent(start + 2, channel),
        );
        attribute.setComponent(start + 2, channel, second);
      }
    attribute.needsUpdate = true;
  }
}
