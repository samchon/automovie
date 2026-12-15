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
  let dx: number = 0;
  let dy: number = 0;
  let dz: number = 0;
  const start: number = layout.posOffsets[vertexIndex]!;
  const end: number = layout.posOffsets[vertexIndex + 1]!;
  const entries: Float32Array = layout.posEntries;
  for (let e: number = start; e < end; ++e) {
    const src: number = e * 4;
    const t: number = Math.round(entries[src + 3]!);
    const weight: number = influences[t] ?? 0;
    if (weight === 0) continue;
    dx += entries[src]! * weight;
    dy += entries[src + 1]! * weight;
    dz += entries[src + 2]! * weight;
  }
  return target.set(baseX + dx, baseY + dy, baseZ + dz);
}
