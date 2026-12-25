import type * as THREE from "three";

import type { IAutoMovieRenderDetachedGpuBytes } from "../../scene/assembly/IAutoMovieRenderDetachedGpuBytes";
import { isBufferAttribute } from "../three-kinds/isBufferAttribute";
import type { IPreparedShapePart } from "./IPreparedShapePart";
import type { IPreparedShapePiece } from "./IPreparedShapePiece";
import type { ISparseMorphLayout } from "./ISparseMorphLayout";
import type { ISkinSlopes } from "./ISkinSlopes";
import { readSkinSlopes } from "./readSkinSlopes";
import { readSparseMorphLayout } from "./readSparseMorphLayout";

/**
 * Compute deterministic GPU bytes owned exclusively by one live instance's
 * detached geometries (mutable attributes not shared with the template) and
 * detached CSR morph textures, with the offset tables that a grown layout no
 * longer shares (#5149, #5154).
 */
export function measureDetachedGpuBytes(
  parts: ReadonlyMap<string, IPreparedShapePart>,
  ownedMorphLayouts: readonly ISparseMorphLayout[],
): IAutoMovieRenderDetachedGpuBytes {
  let geometryBytes: number = 0;
  let detachedGeometryCount: number = 0;
  let morphEntryBytes: number = 0;
  for (const part of parts.values()) {
    // The pieces of a part share one table of slopes.
    const first: IPreparedShapePiece | undefined = part.pieces[0];
    const slopes: ISkinSlopes | undefined =
      first === undefined ? undefined : readSkinSlopes(first.mesh.geometry);
    if (slopes !== undefined && slopes !== readSkinSlopes(first!.geometry))
      geometryBytes += slopes.texture.image.data!.byteLength;
    for (let i: number = 0; i < part.pieces.length; ++i) {
      const piece: IPreparedShapePiece = part.pieces[i]!;
      const live: THREE.BufferGeometry = piece.mesh.geometry;
      const template: THREE.BufferGeometry = piece.geometry;
      if (live === template) continue;
      detachedGeometryCount += 1;
      const drawn: ISparseMorphLayout | undefined = readSparseMorphLayout(live);
      if (
        drawn !== undefined &&
        drawn.posOffsetTexture !==
          readSparseMorphLayout(template)?.posOffsetTexture
      )
        morphEntryBytes +=
          drawn.posOffsetTexture.image.data!.byteLength +
          (drawn.normOffsetTexture === null
            ? 0
            : drawn.normOffsetTexture.image.data!.byteLength);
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
