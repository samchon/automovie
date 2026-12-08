import * as THREE from "three";

import type { ICameraOcclusionDrawRange } from "./ICameraOcclusionDrawRange";

/**
 * Clip a box crossing the eye against the WebGL near plane z + w = 0.
 * Each projected coordinate is a ratio with positive denominator on the
 * surviving box. Its extrema are at surviving corners or clipped edge ends.
 */
export function projectNearClippedRange(
  bounds: THREE.Box3,
  projection: THREE.Matrix4,
): ICameraOcclusionDrawRange | undefined {
  const corners: THREE.Vector4[] = [];
  const distances: number[] = [];
  for (const x of [bounds.min.x, bounds.max.x])
    for (const y of [bounds.min.y, bounds.max.y])
      for (const z of [bounds.min.z, bounds.max.z]) {
        const corner: THREE.Vector4 = new THREE.Vector4(
          x,
          y,
          z,
          1,
        ).applyMatrix4(projection);
        corners.push(corner);
        distances.push(corner.z + corner.w);
      }

  const vertices: THREE.Vector4[] = [];
  for (const [index, corner] of corners.entries()) {
    const a: number = distances[index]!;
    if (a >= 0) vertices.push(corner);
    for (const axis of [1, 2, 4]) {
      const other: number = index ^ axis;
      const b: number = distances[other]!;
      if (other <= index || a === 0 || b === 0 || a < 0 === b < 0) continue;
      // Opposite signs make a - b nonzero, so the crossing is well placed.
      vertices.push(corner.clone().lerp(corners[other]!, a / (a - b)));
    }
  }
  const min: THREE.Vector3 = new THREE.Vector3(Infinity, Infinity, Infinity);
  const max: THREE.Vector3 = new THREE.Vector3(-Infinity, -Infinity, -Infinity);
  const point: THREE.Vector3 = new THREE.Vector3();
  for (const vertex of vertices) {
    if (vertex.w <= 0) return undefined;
    point.set(vertex.x / vertex.w, vertex.y / vertex.w, vertex.z / vertex.w);
    min.min(point);
    max.max(point);
  }
  return { min, max };
}
