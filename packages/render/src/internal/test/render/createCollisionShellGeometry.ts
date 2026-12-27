import * as THREE from "three";

/** Build two box shells with independent directions and an optional split seam. */
export function createCollisionShellGeometry(
  reverseInner: boolean,
  separateSeam: boolean = false,
): THREE.BufferGeometry {
  const positions: number[] = [];
  const shells: readonly (readonly [number, boolean])[] = [
    [4, false],
    [2, reverseInner],
  ];
  for (const [size, reverse] of shells) {
    const box: THREE.BoxGeometry = new THREE.BoxGeometry(size, size, size);
    const vertices: THREE.BufferAttribute | THREE.InterleavedBufferAttribute =
      box.getAttribute("position");
    const index: THREE.BufferAttribute = box.getIndex()!;
    const order: readonly number[] = reverse ? [0, 2, 1] : [0, 1, 2];
    for (let offset: number = 0; offset < index.count; offset += 3)
      for (const corner of order) {
        const vertex: number = index.getX(offset + corner);
        positions.push(
          vertices.getX(vertex),
          vertices.getY(vertex),
          vertices.getZ(vertex),
        );
      }
    box.dispose();
  }
  if (separateSeam) positions[0] = positions[0]! + (1 / 4194304);
  return new THREE.BufferGeometry().setAttribute(
    "position",
    new THREE.Float32BufferAttribute(positions, 3),
  );
}
