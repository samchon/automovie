import * as THREE from "three";

import type { ICameraOcclusionDrawRange } from "./ICameraOcclusionDrawRange";
import { projectNearClippedRange } from "./projectNearClippedRange";

/**
 * Projects the enclosing box only where the homogeneous divide is continuous.
 */
export function projectRange(
  bounds: THREE.Box3,
  projection: THREE.Matrix4,
): ICameraOcclusionDrawRange | undefined {
  if (bounds.isEmpty()) return undefined;
  const min: THREE.Vector3 = new THREE.Vector3(Infinity, Infinity, Infinity);
  const max: THREE.Vector3 = new THREE.Vector3(-Infinity, -Infinity, -Infinity);
  const clip: THREE.Vector4 = new THREE.Vector4();
  const point: THREE.Vector3 = new THREE.Vector3();
  for (const x of [bounds.min.x, bounds.max.x])
    for (const y of [bounds.min.y, bounds.max.y])
      for (const z of [bounds.min.z, bounds.max.z]) {
        clip.set(x, y, z, 1).applyMatrix4(projection);
        if (clip.w <= 0) return projectNearClippedRange(bounds, projection);
        point.set(clip.x / clip.w, clip.y / clip.w, clip.z / clip.w);
        min.min(point);
        max.max(point);
      }
  return { min, max };
}
