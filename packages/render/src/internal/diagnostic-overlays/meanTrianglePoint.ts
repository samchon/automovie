import * as THREE from "three";

/** The mean of a triangle's three posed corners by a point's weights. */
export function meanTrianglePoint(
  positions: ArrayLike<number>,
  barycentric: readonly [number, number, number],
): THREE.Vector3 {
  const at: THREE.Vector3 = new THREE.Vector3();
  for (const [corner, weight] of barycentric.entries()) {
    at.x += weight * positions[corner * 3]!;
    at.y += weight * positions[corner * 3 + 1]!;
    at.z += weight * positions[corner * 3 + 2]!;
  }
  return at;
}
