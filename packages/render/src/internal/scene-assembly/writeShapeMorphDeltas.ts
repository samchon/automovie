import * as THREE from "three";

import type { IAutoMovieRenderShapeMorphDelta } from "../../scene/IAutoMovieRenderShapeMorphDelta";
import { createContactGeometry } from "../skeletal-pose/createContactGeometry";
import type { IPieceMorphDeltaCache } from "./IPieceMorphDeltaCache";
import type { IPreparedShapePart } from "./IPreparedShapePart";
import type { IPreparedShapePiece } from "./IPreparedShapePiece";
import type { IShapeMorphDeltaWorkspace } from "./IShapeMorphDeltaWorkspace";
import type { IShapeMorphWriteStats } from "./IShapeMorphWriteStats";
import type { ISparseMorphLayout } from "./ISparseMorphLayout";
import { readSparseMorphLayout } from "./readSparseMorphLayout";

/** Maximum queued single-row `DataTexture.addUpdateRange` spans before full fallback. */
const MAX_TEXTURE_UPDATE_RANGES: number = 64;

/**
 * Rewrite transported morph target deltas in place on one part's pieces for
 * one instance (#5154).
 *
 * Each piece carrying a `#5149` CSR `ISparseMorphLayout` detaches an
 * instance-owned layout on first rewrite: it shares the template's immutable
 * `posOffsets`/`normOffsets` textures and allocates mutable `posEntries` (and
 * optional `normEntries`) backing buffers + textures owned by the instance's
 * `ownedMorphLayouts` list. Subsequent slider updates overwrite those entry
 * buffers in place through pre-indexed flat CSR-by-target tables and a
 * reusable per-part `Int32Array` slot table, incurring zero GPU or heap
 * allocations and preserving full sibling isolation.
 *
 * Preflight validation in `prepareApplyShape` rejects any nonzero position or
 * normal delta outside the template target's fixed CSR support before mutation,
 * so every requested nonzero motion lands in an existing CSR entry while
 * immutable offset textures stay shared without reallocation.
 * Incrementing `layout.version` invalidates `PosedSkinnedMesh`'s CPU
 * `evaluateSkinPose` cache without bumping `position.needsUpdate` or forcing a
 * redundant rest-position VBO upload.
 */
export function writeShapeMorphDeltas(
  part: IPreparedShapePart,
  deltas: readonly IAutoMovieRenderShapeMorphDelta[],
  ownedGeometries: THREE.BufferGeometry[],
  ownedMorphLayouts: ISparseMorphLayout[],
  workspace?: IShapeMorphDeltaWorkspace,
  stats?: IShapeMorphWriteStats,
): void {
  if (deltas.length === 0) {
    if (workspace !== undefined) workspace.lastChanged = false;
    return;
  }

  const pieceCaches: Map<IPreparedShapePiece, IPieceMorphDeltaCache> =
    workspace?.pieceCaches ?? new Map();
  const vertexSlotScratchByPart: Map<IPreparedShapePart, Int32Array> =
    workspace?.vertexSlotScratchByPart ?? new Map();
  let vertexToOffset: Int32Array | undefined;
  let anyPieceChanged: boolean = false;

  for (const piece of part.pieces) {
    const templateLayout: ISparseMorphLayout | undefined =
      readSparseMorphLayout(piece.geometry);
    if (templateLayout === undefined) continue;

    // Fast skip before detaching when this piece carries none of the updated targets.
    let cache: IPieceMorphDeltaCache | undefined = pieceCaches.get(piece);
    let newlyDetached: boolean = false;
    if (cache === undefined) {
      let pieceAffected: boolean = false;
      for (let i: number = 0; i < deltas.length; ++i) {
        if (templateLayout.names.includes(deltas[i]!.name)) {
          pieceAffected = true;
          break;
        }
      }
      if (!pieceAffected) continue;
      if (stats !== undefined && piece.mesh.geometry === piece.geometry)
        stats.geometriesDetached += 1;
      const geometry: THREE.BufferGeometry = ownPieceGeometry(
        piece,
        ownedGeometries,
      );
      const existingLayout: ISparseMorphLayout | undefined =
        readSparseMorphLayout(geometry);
      newlyDetached =
        existingLayout === undefined || existingLayout === templateLayout;
      if (stats !== undefined && newlyDetached) stats.morphLayoutsDetached += 1;
      const layout: ISparseMorphLayout = ownPieceMorphLayout(
        geometry,
        templateLayout,
        ownedMorphLayouts,
      );
      cache = buildPieceMorphDeltaCache(
        layout,
        geometry.userData.automovieSourceVertices as Int32Array | undefined,
      );
      pieceCaches.set(piece, cache);
    }

    const layout: ISparseMorphLayout = cache.layout;
    const posEntries: Float32Array = layout.posEntries;
    const posTargetStarts: Int32Array = cache.posTargetStarts;
    const posEntryOffsets: Int32Array = cache.posEntryOffsets;
    const posSourceVertices: Int32Array = cache.posSourceVertices;
    const normEntries: Uint16Array | null = layout.normEntries;
    const normTargetStarts: Int32Array | null = cache.normTargetStarts;
    const normEntryOffsets: Int32Array | null = cache.normEntryOffsets;
    const normSourceVertices: Int32Array | null = cache.normSourceVertices;
    const posWidth: number = layout.posEntrySize.x;
    const posHeight: number = layout.posEntrySize.y;
    const posDirtyRows: Uint8Array = cache.posDirtyRows;
    const normWidth: number = layout.normEntrySize?.x ?? 0;
    const normHeight: number = layout.normEntrySize?.y ?? 0;
    const normDirtyRows: Uint8Array | null = cache.normDirtyRows;
    const trackPosRows: boolean = !newlyDetached && cache.posUploaded && !cache.posFullPending;
    const trackNormRows: boolean =
      !newlyDetached &&
      normDirtyRows !== null &&
      cache.normUploaded &&
      !cache.normFullPending;

    let posUpdated: boolean = false;
    let normUpdated: boolean = false;
    let posDirtyRowCount: number = 0;
    let normDirtyRowCount: number = 0;

    for (let d: number = 0; d < deltas.length; ++d) {
      const delta: IAutoMovieRenderShapeMorphDelta = deltas[d]!;
      const targetIndex: number | undefined = cache.targetIndexByName.get(
        delta.name,
      );
      if (targetIndex === undefined) continue;

      const posStart: number = posTargetStarts[targetIndex]!;
      const posEnd: number = posTargetStarts[targetIndex + 1]!;
      const writeNormals: boolean =
        delta.normals !== undefined &&
        delta.normals !== null &&
        normEntries !== null &&
        normTargetStarts !== null &&
        normEntryOffsets !== null &&
        normSourceVertices !== null;
      const normStart: number = writeNormals
        ? normTargetStarts![targetIndex]!
        : 0;
      const normEnd: number = writeNormals
        ? normTargetStarts![targetIndex + 1]!
        : 0;
      if (posStart === posEnd && normStart === normEnd) continue;

      const positions: ArrayLike<number> = delta.positions;
      const normals: ArrayLike<number> | null = delta.normals ?? null;
      const indices: ArrayLike<number> | null = delta.indices ?? null;
      let targetPosChanged: number = 0;
      let targetNormChanged: number = 0;

      if (indices === null) {
        for (let j: number = posStart; j < posEnd; ++j) {
          const dst: number = posEntryOffsets[j]!;
          const src: number = 3 * posSourceVertices[j]!;
          const nx: number = Math.fround(positions[src]!);
          const ny: number = Math.fround(positions[src + 1]!);
          const nz: number = Math.fround(positions[src + 2]!);
          if (
            newlyDetached ||
            posEntries[dst] !== nx ||
            posEntries[dst + 1] !== ny ||
            posEntries[dst + 2] !== nz
          ) {
            posEntries[dst] = nx;
            posEntries[dst + 1] = ny;
            posEntries[dst + 2] = nz;
            posUpdated = true;
            targetPosChanged += 1;
            if (trackPosRows) {
              const row: number = Math.floor((dst >>> 2) / posWidth);
              if (posDirtyRows[row] === 0) {
                posDirtyRows[row] = 1;
                posDirtyRowCount += 1;
              }
            }
          }
        }
        if (writeNormals && normStart < normEnd) {
          const nSrc: ArrayLike<number> = normals!;
          for (let j: number = normStart; j < normEnd; ++j) {
            const dst: number = normEntryOffsets![j]!;
            const src: number = 3 * normSourceVertices![j]!;
            const hx: number = THREE.DataUtils.toHalfFloat(nSrc[src]!);
            const hy: number = THREE.DataUtils.toHalfFloat(nSrc[src + 1]!);
            const hz: number = THREE.DataUtils.toHalfFloat(nSrc[src + 2]!);
            if (
              newlyDetached ||
              normEntries![dst] !== hx ||
              normEntries![dst + 1] !== hy ||
              normEntries![dst + 2] !== hz
            ) {
              normEntries![dst] = hx;
              normEntries![dst + 1] = hy;
              normEntries![dst + 2] = hz;
              normUpdated = true;
              targetNormChanged += 1;
              if (trackNormRows) {
                const row: number = Math.floor((dst >>> 2) / normWidth);
                if (normDirtyRows![row] === 0) {
                  normDirtyRows![row] = 1;
                  normDirtyRowCount += 1;
                }
              }
            }
          }
        }
      } else {
        if (vertexToOffset === undefined) {
          vertexToOffset = vertexSlotScratchByPart.get(part);
          if (vertexToOffset === undefined) {
            vertexToOffset = new Int32Array(part.vertices).fill(-1);
            vertexSlotScratchByPart.set(part, vertexToOffset);
          }
        }
        for (let k: number = 0; k < indices.length; ++k)
          vertexToOffset[indices[k]!] = 3 * k;

        for (let j: number = posStart; j < posEnd; ++j) {
          const dst: number = posEntryOffsets[j]!;
          const src: number = vertexToOffset[posSourceVertices[j]!]!;
          const nx: number = src < 0 ? 0 : Math.fround(positions[src]!);
          const ny: number = src < 0 ? 0 : Math.fround(positions[src + 1]!);
          const nz: number = src < 0 ? 0 : Math.fround(positions[src + 2]!);
          if (
            newlyDetached ||
            posEntries[dst] !== nx ||
            posEntries[dst + 1] !== ny ||
            posEntries[dst + 2] !== nz
          ) {
            posEntries[dst] = nx;
            posEntries[dst + 1] = ny;
            posEntries[dst + 2] = nz;
            posUpdated = true;
            targetPosChanged += 1;
            if (trackPosRows) {
              const row: number = Math.floor((dst >>> 2) / posWidth);
              if (posDirtyRows[row] === 0) {
                posDirtyRows[row] = 1;
                posDirtyRowCount += 1;
              }
            }
          }
        }

        if (writeNormals && normStart < normEnd) {
          const nSrc: ArrayLike<number> = normals!;
          for (let j: number = normStart; j < normEnd; ++j) {
            const dst: number = normEntryOffsets![j]!;
            const src: number = vertexToOffset[normSourceVertices![j]!]!;
            const hx: number =
              src < 0 ? 0 : THREE.DataUtils.toHalfFloat(nSrc[src]!);
            const hy: number =
              src < 0 ? 0 : THREE.DataUtils.toHalfFloat(nSrc[src + 1]!);
            const hz: number =
              src < 0 ? 0 : THREE.DataUtils.toHalfFloat(nSrc[src + 2]!);
            if (
              newlyDetached ||
              normEntries![dst] !== hx ||
              normEntries![dst + 1] !== hy ||
              normEntries![dst + 2] !== hz
            ) {
              normEntries![dst] = hx;
              normEntries![dst + 1] = hy;
              normEntries![dst + 2] = hz;
              normUpdated = true;
              targetNormChanged += 1;
              if (trackNormRows) {
                const row: number = Math.floor((dst >>> 2) / normWidth);
                if (normDirtyRows![row] === 0) {
                  normDirtyRows![row] = 1;
                  normDirtyRowCount += 1;
                }
              }
            }
          }
        }

        for (let k: number = 0; k < indices.length; ++k)
          vertexToOffset[indices[k]!] = -1;
      }

      if (stats !== undefined && (targetPosChanged > 0 || targetNormChanged > 0)) {
        stats.morphTargetsWritten += 1;
        stats.morphPosEntriesWritten += targetPosChanged;
        stats.morphNormEntriesWritten += targetNormChanged;
      }
    }

    if (posUpdated) {
      if (
        trackPosRows &&
        posDirtyRowCount > 0 &&
        posDirtyRowCount <= posHeight * 0.5 &&
        layout.posEntryTexture.updateRanges.length + posDirtyRowCount <=
          MAX_TEXTURE_UPDATE_RANGES
      ) {
        const rowComponents: number = posWidth * 4;
        for (let row: number = 0; row < posHeight; ++row) {
          if (posDirtyRows[row] === 0) continue;
          posDirtyRows[row] = 0;
          layout.posEntryTexture.addUpdateRange(
            row * rowComponents,
            rowComponents,
          );
        }
        layout.posEntryTexture.needsUpdate = true;
        if (stats !== undefined)
          stats.morphUploadBytes += posDirtyRowCount * posWidth * 16;
      } else {
        if (posDirtyRowCount > 0) posDirtyRows.fill(0);
        layout.posEntryTexture.clearUpdateRanges();
        cache.posFullPending = true;
        layout.posEntryTexture.needsUpdate = true;
        if (stats !== undefined)
          stats.morphUploadBytes += layout.posEntries.byteLength;
      }
    }

    if (normUpdated && layout.normEntryTexture !== null && layout.normEntries !== null) {
      if (
        trackNormRows &&
        normDirtyRows !== null &&
        normDirtyRowCount > 0 &&
        normDirtyRowCount <= normHeight * 0.5 &&
        layout.normEntryTexture.updateRanges.length + normDirtyRowCount <=
          MAX_TEXTURE_UPDATE_RANGES
      ) {
        const rowComponents: number = normWidth * 4;
        for (let row: number = 0; row < normHeight; ++row) {
          if (normDirtyRows[row] === 0) continue;
          normDirtyRows[row] = 0;
          layout.normEntryTexture.addUpdateRange(
            row * rowComponents,
            rowComponents,
          );
        }
        layout.normEntryTexture.needsUpdate = true;
        if (stats !== undefined)
          stats.morphUploadBytes += normDirtyRowCount * normWidth * 8;
      } else {
        if (normDirtyRows !== null && normDirtyRowCount > 0)
          normDirtyRows.fill(0);
        layout.normEntryTexture.clearUpdateRanges();
        cache.normFullPending = true;
        layout.normEntryTexture.needsUpdate = true;
        if (stats !== undefined)
          stats.morphUploadBytes += layout.normEntries.byteLength;
      }
    }

    if (posUpdated || normUpdated) {
      layout.version += 1;
      anyPieceChanged = true;
    }
  }
  if (workspace !== undefined) workspace.lastChanged = anyPieceChanged;
}

function buildPieceMorphDeltaCache(
  layout: ISparseMorphLayout,
  sourceVertices: Int32Array | undefined,
): IPieceMorphDeltaCache {
  const targetCount: number = layout.targetCount;
  const vertexCount: number = layout.vertexCount;
  const targetIndexByName: Map<string, number> = new Map();
  for (let t: number = 0; t < targetCount; ++t)
    targetIndexByName.set(layout.names[t]!, t);

  const posOffsets: Uint32Array = layout.posOffsets;
  const posEntries: Float32Array = layout.posEntries;
  const posTargetStarts: Int32Array = new Int32Array(targetCount + 1);
  for (let local: number = 0; local < vertexCount; ++local) {
    const start: number = posOffsets[local]!;
    const end: number = posOffsets[local + 1]!;
    for (let e: number = start; e < end; ++e) {
      const t: number = Math.round(posEntries[e * 4 + 3]!);
      posTargetStarts[t + 1] = posTargetStarts[t + 1]! + 1;
    }
  }
  for (let t: number = 0; t < targetCount; ++t)
    posTargetStarts[t + 1] = posTargetStarts[t + 1]! + posTargetStarts[t]!;
  const posEntryOffsets: Int32Array = new Int32Array(posTargetStarts[targetCount]!);
  const posSourceVertices: Int32Array = new Int32Array(
    posTargetStarts[targetCount]!,
  );
  const posCursor: Int32Array = posTargetStarts.slice(0, targetCount);
  for (let local: number = 0; local < vertexCount; ++local) {
    const start: number = posOffsets[local]!;
    const end: number = posOffsets[local + 1]!;
    if (start === end) continue;
    const sourceVertex: number = sourceVertices?.[local] ?? local;
    for (let e: number = start; e < end; ++e) {
      const dst: number = e * 4;
      const t: number = Math.round(posEntries[dst + 3]!);
      const at: number = posCursor[t]!;
      posCursor[t] = at + 1;
      posEntryOffsets[at] = dst;
      posSourceVertices[at] = sourceVertex;
    }
  }

  let normTargetStarts: Int32Array | null = null;
  let normEntryOffsets: Int32Array | null = null;
  let normSourceVertices: Int32Array | null = null;
  if (
    layout.hasNormals &&
    layout.normOffsets !== null &&
    layout.normEntries !== null
  ) {
    const normOffsets: Uint32Array = layout.normOffsets;
    const normEntries: Uint16Array = layout.normEntries;
    normTargetStarts = new Int32Array(targetCount + 1);
    for (let local: number = 0; local < vertexCount; ++local) {
      const start: number = normOffsets[local]!;
      const end: number = normOffsets[local + 1]!;
      for (let e: number = start; e < end; ++e) {
        const t: number = Math.round(
          THREE.DataUtils.fromHalfFloat(normEntries[e * 4 + 3]!),
        );
        normTargetStarts[t + 1] = normTargetStarts[t + 1]! + 1;
      }
    }
    for (let t: number = 0; t < targetCount; ++t)
      normTargetStarts[t + 1] =
        normTargetStarts[t + 1]! + normTargetStarts[t]!;
    normEntryOffsets = new Int32Array(normTargetStarts[targetCount]!);
    normSourceVertices = new Int32Array(normTargetStarts[targetCount]!);
    const normCursor: Int32Array = normTargetStarts.slice(0, targetCount);
    for (let local: number = 0; local < vertexCount; ++local) {
      const start: number = normOffsets[local]!;
      const end: number = normOffsets[local + 1]!;
      if (start === end) continue;
      const sourceVertex: number = sourceVertices?.[local] ?? local;
      for (let e: number = start; e < end; ++e) {
        const dst: number = e * 4;
        const t: number = Math.round(
          THREE.DataUtils.fromHalfFloat(normEntries[dst + 3]!),
        );
        const at: number = normCursor[t]!;
        normCursor[t] = at + 1;
        normEntryOffsets[at] = dst;
        normSourceVertices[at] = sourceVertex;
      }
    }
  }

  const cache: IPieceMorphDeltaCache = {
    layout,
    targetIndexByName,
    posTargetStarts,
    posEntryOffsets,
    posSourceVertices,
    normTargetStarts,
    normEntryOffsets,
    normSourceVertices,
    posUploaded: false,
    posFullPending: true,
    posDirtyRows: new Uint8Array(layout.posEntrySize.y),
    normUploaded: false,
    normFullPending: true,
    normDirtyRows:
      layout.normEntrySize === null
        ? null
        : new Uint8Array(layout.normEntrySize.y),
  };
  layout.posEntryTexture.onUpdate = (): void => {
    cache.posUploaded = true;
    cache.posFullPending = false;
  };
  if (layout.normEntryTexture !== null) {
    layout.normEntryTexture.onUpdate = (): void => {
      cache.normUploaded = true;
      cache.normFullPending = false;
    };
  }
  return cache;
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
    version: 0,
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
