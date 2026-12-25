import type * as THREE from "three";

import type { IAutoMovieRenderMorphUploadStats } from "../../scene/skeletal/IAutoMovieRenderMorphUploadStats";
import type { ISparseMorphLayout } from "./ISparseMorphLayout";
import { readSparseMorphLayout } from "./readSparseMorphLayout";

/**
 * Aggregate deterministic resident GPU texture bytes and CSR entry counts
 * across all shared geometries of a prepared render model (#5149).
 */
export function measureMorphUploadStats(
  geometries: readonly THREE.BufferGeometry[],
): IAutoMovieRenderMorphUploadStats {
  let pieceCount: number = 0;
  let vertexCount: number = 0;
  let targetCount: number = 0;
  let posEntryCount: number = 0;
  let normEntryCount: number = 0;
  let textureCount: number = 0;
  let posOffsetBytes: number = 0;
  let posEntryBytes: number = 0;
  let normOffsetBytes: number = 0;
  let normEntryBytes: number = 0;

  for (let i: number = 0; i < geometries.length; ++i) {
    const layout: ISparseMorphLayout | undefined = readSparseMorphLayout(
      geometries[i]!,
    );
    if (layout === undefined) continue;
    pieceCount += 1;
    vertexCount += layout.vertexCount;
    targetCount += layout.targetCount;
    posEntryCount += layout.posEntryCount;
    normEntryCount += layout.normEntryCount;
    textureCount += layout.textureCount;
    posOffsetBytes +=
      layout.posOffsetSize.x * layout.posOffsetSize.y * layout.posOffsetSize.z * 4;
    posEntryBytes +=
      layout.posEntrySize.x * layout.posEntrySize.y * layout.posEntrySize.z * 16;
    if (
      layout.hasNormals &&
      layout.normOffsetSize !== null &&
      layout.normEntrySize !== null
    ) {
      normOffsetBytes +=
        layout.normOffsetSize.x * layout.normOffsetSize.y * layout.normOffsetSize.z * 4;
      normEntryBytes +=
        layout.normEntrySize.x * layout.normEntrySize.y * layout.normEntrySize.z * 8;
    }
  }

  return {
    pieceCount,
    vertexCount,
    targetCount,
    posEntryCount,
    normEntryCount,
    textureCount,
    posOffsetBytes,
    posEntryBytes,
    normOffsetBytes,
    normEntryBytes,
    totalBytes:
      posOffsetBytes + posEntryBytes + normOffsetBytes + normEntryBytes,
  };
}
