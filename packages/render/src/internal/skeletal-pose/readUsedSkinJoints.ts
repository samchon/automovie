import * as THREE from "three";

/**
 * Skeleton slots with a nonzero weight on some vertex, ascending.
 */
export function readUsedSkinJoints(
  indices: THREE.BufferAttribute,
  weights: THREE.BufferAttribute,
  indices1: THREE.BufferAttribute | null = null,
  weights1: THREE.BufferAttribute | null = null,
): Int32Array {
  const used: Set<number> = new Set();
  for (let v: number = 0; v < indices.count; ++v) {
    if (weights.getX(v) !== 0) used.add(indices.getX(v));
    if (weights.getY(v) !== 0) used.add(indices.getY(v));
    if (weights.getZ(v) !== 0) used.add(indices.getZ(v));
    if (weights.getW(v) !== 0) used.add(indices.getW(v));
    if (indices1 !== null && weights1 !== null) {
      if (weights1.getX(v) !== 0) used.add(indices1.getX(v));
      if (weights1.getY(v) !== 0) used.add(indices1.getY(v));
      if (weights1.getZ(v) !== 0) used.add(indices1.getZ(v));
      if (weights1.getW(v) !== 0) used.add(indices1.getW(v));
    }
  }
  return Int32Array.from(
    [...used].sort((x: number, y: number): number => x - y),
  );
}
