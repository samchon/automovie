import type * as THREE from "three";

import type { ISparseMorphLayout } from "../scene-assembly/ISparseMorphLayout";

/**
 * Evaluate one vertex's relative sparse morph position on the CPU in the
 * exact ascending target-index order the GPU vertex shader accumulates.
 */
export function evaluateSparseMorphPosition(
  layout: ISparseMorphLayout,
  vertexIndex: number,
  baseX: number,
  baseY: number,
  baseZ: number,
  influences: readonly number[],
  target: THREE.Vector3,
): THREE.Vector3 {
  let x: number = baseX;
  let y: number = baseY;
  let z: number = baseZ;
  const start: number = layout.posOffsets[vertexIndex]!;
  const end: number = layout.posOffsets[vertexIndex + 1]!;
  const entries: Float32Array = layout.posEntries;
  for (let e: number = start; e < end; ++e) {
    const src: number = e * 4;
    const t: number = Math.round(entries[src + 3]!);
    const weight: number = influences[t] ?? 0;
    if (weight === 0) continue;
    x += entries[src]! * weight;
    y += entries[src + 1]! * weight;
    z += entries[src + 2]! * weight;
  }
  return target.set(x, y, z);
}
