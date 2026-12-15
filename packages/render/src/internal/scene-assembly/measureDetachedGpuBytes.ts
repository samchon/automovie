import type * as THREE from "three";

import type { IAutoMovieRenderDetachedGpuBytes } from "../../scene/assembly/IAutoMovieRenderDetachedGpuBytes";
import { isBufferAttribute } from "../three-kinds/isBufferAttribute";
import type { IPreparedShapePart } from "./IPreparedShapePart";
import type { IPreparedShapePiece } from "./IPreparedShapePiece";
import type { ISparseMorphLayout } from "./ISparseMorphLayout";

/**
 * Compute deterministic GPU bytes owned exclusively by one live instance's
 * detached geometries (mutable attributes not shared with the template) and
 * detached CSR morph entry textures (#5149, #5154).
 */
export function measureDetachedGpuBytes(
  parts: ReadonlyMap<string, IPreparedShapePart>,
  ownedMorphLayouts: readonly ISparseMorphLayout[],
): IAutoMovieRenderDetachedGpuBytes {
  let geometryBytes: number = 0;
  let detachedGeometryCount: number = 0;
  for (const part of parts.values()) {
    for (let i: number = 0; i < part.pieces.length; ++i) {
      const piece: IPreparedShapePiece = part.pieces[i]!;
      const live: THREE.BufferGeometry = piece.mesh.geometry;
      const template: THREE.BufferGeometry = piece.geometry;
      if (live === template) continue;
      detachedGeometryCount += 1;
      for (const name of Object.keys(live.attributes)) {
        const attr:
          | THREE.BufferAttribute
          | THREE.InterleavedBufferAttribute
          | undefined = live.getAttribute(name);
        if (attr === undefined || attr === template.getAttribute(name))
          continue;
        if (isBufferAttribute(attr)) geometryBytes += attr.array.byteLength;
      }
    }
  }

  let morphEntryBytes: number = 0;
  for (let i: number = 0; i < ownedMorphLayouts.length; ++i) {
    const layout: ISparseMorphLayout = ownedMorphLayouts[i]!;
    morphEntryBytes += layout.posEntries.byteLength;
    if (layout.normEntries !== null)
      morphEntryBytes += layout.normEntries.byteLength;
  }

  return {
    geometryBytes,
    morphEntryBytes,
    totalBytes: geometryBytes + morphEntryBytes,
    detachedGeometryCount,
    detachedMorphLayoutCount: ownedMorphLayouts.length,
  };
}
