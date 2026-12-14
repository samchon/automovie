import * as THREE from "three";

import type { ISparseMorphLayout } from "../scene-assembly/ISparseMorphLayout";

/**
 * Accumulate one vertex's sparse morph normal deltas on the CPU using the
 * exact Float16 values uploaded to the GPU `RGBA16F` normal entry texture.
 */
export function evaluateSparseMorphNormal(
  layout: ISparseMorphLayout,
  vertexIndex: number,
  influences: readonly number[],
  target: THREE.Vector3 | THREE.Vector4,
): THREE.Vector3 | THREE.Vector4 {
  const offsets: Uint32Array | null = layout.normOffsets;
  const entries: Uint16Array | null = layout.normEntries;
  if (offsets === null || entries === null) return target;
  const start: number = offsets[vertexIndex]!;
  const end: number = offsets[vertexIndex + 1]!;
  for (let e: number = start; e < end; ++e) {
    const src: number = e * 4;
    const t: number = Math.round(THREE.DataUtils.fromHalfFloat(entries[src + 3]!));
    const weight: number = influences[t] ?? 0;
    if (weight === 0) continue;
    target.x += weight * THREE.DataUtils.fromHalfFloat(entries[src]!);
    target.y += weight * THREE.DataUtils.fromHalfFloat(entries[src + 1]!);
    target.z += weight * THREE.DataUtils.fromHalfFloat(entries[src + 2]!);
  }
  return target;
}
