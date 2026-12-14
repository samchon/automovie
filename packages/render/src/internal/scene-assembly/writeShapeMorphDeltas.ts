import * as THREE from "three";

import type { IAutoMovieRenderShapeMorphDelta } from "../../scene/IAutoMovieRenderShapeMorphDelta";
import { createContactGeometry } from "../skeletal-pose/createContactGeometry";
import type { IPreparedShapePart } from "./IPreparedShapePart";
import type { IPreparedShapePiece } from "./IPreparedShapePiece";
import type { ISparseMorphLayout } from "./ISparseMorphLayout";
import { readBufferAttribute } from "./readBufferAttribute";
import { readSparseMorphLayout } from "./readSparseMorphLayout";

/**
 * Rewrite transported morph target deltas in place on one part's pieces for
 * one instance (#5154).
 *
 * Each piece carrying a `#5149` CSR `ISparseMorphLayout` detaches an
 * instance-owned layout on first rewrite: it shares the template's immutable
 * `posOffsets`/`normOffsets` textures and allocates mutable `posEntries` (and
 * optional `normEntries`) backing buffers + textures owned by the instance's
 * `ownedMorphLayouts` list. Subsequent slider updates overwrite those entry
 * buffers in place and flag `needsUpdate = true` with zero GPU allocations and
 * full sibling isolation.
 *
 * Bumping `position.needsUpdate = true` ensures `PosedSkinnedMesh`'s CPU
 * `evaluateSkinPose` cache observes the updated CSR deltas even when an
 * `applyShape` call updates `morphDeltas` without rewriting `positions`.
 */
export function writeShapeMorphDeltas(
  part: IPreparedShapePart,
  deltas: readonly IAutoMovieRenderShapeMorphDelta[],
  ownedGeometries: THREE.BufferGeometry[],
  ownedMorphLayouts: ISparseMorphLayout[],
): void {
  if (deltas.length === 0) return;

  // Build per-target dense/indexed lookup maps by target name once per call.
  const byName: Map<string, ITargetDeltaLookup> = new Map();
  for (const delta of deltas) {
    const indices: ArrayLike<number> | null = delta.indices ?? null;
    let indexMap: Map<number, number> | null = null;
    if (indices !== null) {
      indexMap = new Map();
      for (let k: number = 0; k < indices.length; ++k)
        indexMap.set(indices[k]!, k);
    }
    byName.set(delta.name, {
      positions: delta.positions,
      normals: delta.normals ?? null,
      indexMap,
    });
  }

  for (const piece of part.pieces) {
    const templateLayout: ISparseMorphLayout | undefined =
      readSparseMorphLayout(piece.geometry);
    if (templateLayout === undefined) continue;

    // Skip pieces whose local target subset intersects none of the updated names.
    let pieceAffected: boolean = false;
    for (const name of templateLayout.names) {
      if (byName.has(name)) {
        pieceAffected = true;
        break;
      }
    }
    if (!pieceAffected) continue;

    const geometry: THREE.BufferGeometry = ownPieceGeometry(
      piece,
      ownedGeometries,
    );
    const layout: ISparseMorphLayout = ownPieceMorphLayout(
      geometry,
      templateLayout,
      ownedMorphLayouts,
    );

    const sourceVertices: Int32Array | undefined =
      geometry.userData.automovieSourceVertices;
    const targetLookups: (ITargetDeltaLookup | undefined)[] = layout.names.map(
      (name: string): ITargetDeltaLookup | undefined => byName.get(name),
    );

    // Update CSR position entries in place.
    const posOffsets: Uint32Array = layout.posOffsets;
    const posEntries: Float32Array = layout.posEntries;
    const vertexCount: number = layout.vertexCount;
    let posUpdated: boolean = false;
    for (let local: number = 0; local < vertexCount; ++local) {
      const start: number = posOffsets[local]!;
      const end: number = posOffsets[local + 1]!;
      if (start === end) continue;
      const sourceVertex: number = sourceVertices?.[local] ?? local;
      for (let e: number = start; e < end; ++e) {
        const dst: number = e * 4;
        const targetIndex: number = Math.round(posEntries[dst + 3]!);
        const lookup: ITargetDeltaLookup | undefined =
          targetLookups[targetIndex];
        if (lookup === undefined) continue;
        const slot: number | undefined =
          lookup.indexMap === null
            ? sourceVertex
            : lookup.indexMap.get(sourceVertex);
        if (slot === undefined) {
          posEntries[dst] = 0;
          posEntries[dst + 1] = 0;
          posEntries[dst + 2] = 0;
        } else {
          const src: number = 3 * slot;
          posEntries[dst] = lookup.positions[src]!;
          posEntries[dst + 1] = lookup.positions[src + 1]!;
          posEntries[dst + 2] = lookup.positions[src + 2]!;
        }
        posUpdated = true;
      }
    }
    if (posUpdated) {
      layout.posEntryTexture.needsUpdate = true;
      // Bump position attribute version so CPU pose caches re-evaluate the
      // updated sparse deltas even when rest positions were not rewritten.
      readBufferAttribute(geometry, "position").needsUpdate = true;
    }

    // Update optional CSR normal entries in place.
    if (
      layout.hasNormals &&
      layout.normOffsets !== null &&
      layout.normEntries !== null &&
      layout.normEntryTexture !== null
    ) {
      const normOffsets: Uint32Array = layout.normOffsets;
      const normEntries: Uint16Array = layout.normEntries;
      let normUpdated: boolean = false;
      for (let local: number = 0; local < vertexCount; ++local) {
        const start: number = normOffsets[local]!;
        const end: number = normOffsets[local + 1]!;
        if (start === end) continue;
        const sourceVertex: number = sourceVertices?.[local] ?? local;
        for (let e: number = start; e < end; ++e) {
          const dst: number = e * 4;
          const targetIndex: number = Math.round(
            THREE.DataUtils.fromHalfFloat(normEntries[dst + 3]!),
          );
          const lookup: ITargetDeltaLookup | undefined =
            targetLookups[targetIndex];
          if (lookup === undefined || lookup.normals === null) continue;
          const slot: number | undefined =
            lookup.indexMap === null
              ? sourceVertex
              : lookup.indexMap.get(sourceVertex);
          if (slot === undefined) {
            normEntries[dst] = 0;
            normEntries[dst + 1] = 0;
            normEntries[dst + 2] = 0;
          } else {
            const src: number = 3 * slot;
            normEntries[dst] = THREE.DataUtils.toHalfFloat(
              lookup.normals[src]!,
            );
            normEntries[dst + 1] = THREE.DataUtils.toHalfFloat(
              lookup.normals[src + 1]!,
            );
            normEntries[dst + 2] = THREE.DataUtils.toHalfFloat(
              lookup.normals[src + 2]!,
            );
          }
          normUpdated = true;
        }
      }
      if (normUpdated) layout.normEntryTexture.needsUpdate = true;
    }
  }
}

function ownPieceGeometry(
  piece: IPreparedShapePiece,
  ownedGeometries: THREE.BufferGeometry[],
): THREE.BufferGeometry {
  if (piece.mesh.geometry === piece.geometry) {
    const cloned: THREE.BufferGeometry = createContactGeometry(
      piece.geometry,
      true,
    );
    piece.mesh.geometry = cloned;
    ownedGeometries.push(cloned);
    return cloned;
  }
  return piece.mesh.geometry;
}

function ownPieceMorphLayout(
  geometry: THREE.BufferGeometry,
  templateLayout: ISparseMorphLayout,
  ownedMorphLayouts: ISparseMorphLayout[],
): ISparseMorphLayout {
  const current: ISparseMorphLayout | undefined =
    readSparseMorphLayout(geometry);
  if (current !== undefined && current !== templateLayout) return current;

  const posEntries: Float32Array<ArrayBuffer> = new Float32Array(
    templateLayout.posEntries,
  );
  const posEntryTexture: THREE.DataTexture = createEntryTexture(
    posEntries,
    templateLayout.posEntrySize.x,
    templateLayout.posEntrySize.y,
    THREE.FloatType,
  );
  const normEntries: Uint16Array<ArrayBuffer> | null =
    templateLayout.hasNormals && templateLayout.normEntries !== null
      ? new Uint16Array(templateLayout.normEntries)
      : null;
  const normEntryTexture: THREE.DataTexture | null =
    normEntries !== null && templateLayout.normEntrySize !== null
      ? createEntryTexture(
          normEntries,
          templateLayout.normEntrySize.x,
          templateLayout.normEntrySize.y,
          THREE.HalfFloatType,
        )
      : null;

  let disposed: boolean = false;
  const detached: ISparseMorphLayout = {
    ...templateLayout,
    posEntries,
    posEntryTexture,
    normEntries,
    normEntryTexture,
    // Dispose ONLY the instance-owned mutable entry textures; the immutable
    // offset textures remain owned by the prepared model template.
    dispose: (): void => {
      if (disposed) return;
      disposed = true;
      posEntryTexture.dispose();
      normEntryTexture?.dispose();
    },
  };
  geometry.userData.automovieMorphLayout = detached;
  ownedMorphLayouts.push(detached);
  return detached;
}

function createEntryTexture(
  data: THREE.TypedArray,
  width: number,
  height: number,
  type: THREE.TextureDataType,
): THREE.DataTexture {
  const texture: THREE.DataTexture = new THREE.DataTexture(
    data,
    width,
    height,
    THREE.RGBAFormat,
    type,
  );
  texture.minFilter = THREE.NearestFilter;
  texture.magFilter = THREE.NearestFilter;
  texture.wrapS = THREE.ClampToEdgeWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.generateMipmaps = false;
  texture.flipY = false;
  texture.unpackAlignment = 4;
  texture.needsUpdate = true;
  return texture;
}

interface ITargetDeltaLookup {
  readonly positions: ArrayLike<number>;
  readonly normals: ArrayLike<number> | null;
  readonly indexMap: ReadonlyMap<number, number> | null;
}
