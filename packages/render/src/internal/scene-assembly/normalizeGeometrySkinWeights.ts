import * as THREE from "three";

import { readBufferAttribute } from "./readBufferAttribute";

/**
 * Normalize per-vertex skin weights across all active influence slots (4 or 8)
 * on a shared template geometry once during model preparation, matching
 * `PosedSkinnedMesh.normalizeSkinWeights` without mutating a caller-owned
 * backing `Float32Array`.
 */
export function normalizeGeometrySkinWeights(
  geometry: THREE.BufferGeometry,
  sharedSourceWeights?: Float32Array | readonly number[] | null,
): void {
  if (!geometry.hasAttribute("skinWeight")) return;
  let w0: THREE.BufferAttribute = readBufferAttribute(geometry, "skinWeight");
  const hasEightSlot: boolean = geometry.hasAttribute("skinWeight1");
  const count: number = w0.count;
  if (!hasEightSlot) {
    let cloned: boolean = false;
    let dirty: boolean = false;
    for (let i: number = 0; i < count; ++i) {
      const x: number = w0.getX(i);
      const y: number = w0.getY(i);
      const z: number = w0.getZ(i);
      const w: number = w0.getW(i);
      const sum: number =
        Math.abs(x) + Math.abs(y) + Math.abs(z) + Math.abs(w);
      if (sum === 1) continue;
      if (!cloned && w0.array === sharedSourceWeights) {
        w0 = w0.clone();
        geometry.setAttribute("skinWeight", w0);
        cloned = true;
      }
      dirty = true;
      if (sum === 0) {
        w0.setXYZW(i, 1, 0, 0, 0);
      } else {
        const inv: number = 1 / sum;
        w0.setXYZW(i, x * inv, y * inv, z * inv, w * inv);
      }
    }
    if (dirty) w0.needsUpdate = true;
    return;
  }
  const w1: THREE.BufferAttribute = readBufferAttribute(
    geometry,
    "skinWeight1",
  );
  let dirty: boolean = false;
  for (let i: number = 0; i < count; ++i) {
    const x0: number = w0.getX(i);
    const y0: number = w0.getY(i);
    const z0: number = w0.getZ(i);
    const ww0: number = w0.getW(i);
    const x1: number = w1.getX(i);
    const y1: number = w1.getY(i);
    const z1: number = w1.getZ(i);
    const ww1: number = w1.getW(i);
    const sum: number =
      Math.abs(x0) +
      Math.abs(y0) +
      Math.abs(z0) +
      Math.abs(ww0) +
      Math.abs(x1) +
      Math.abs(y1) +
      Math.abs(z1) +
      Math.abs(ww1);
    if (sum === 1) continue;
    dirty = true;
    if (sum === 0) {
      w0.setXYZW(i, 1, 0, 0, 0);
      w1.setXYZW(i, 0, 0, 0, 0);
    } else {
      const inv: number = 1 / sum;
      w0.setXYZW(i, x0 * inv, y0 * inv, z0 * inv, ww0 * inv);
      w1.setXYZW(i, x1 * inv, y1 * inv, z1 * inv, ww1 * inv);
    }
  }
  if (dirty) {
    w0.needsUpdate = true;
    w1.needsUpdate = true;
  }
}
