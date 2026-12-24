import { AutoMovieFilmMorphLayoutOperations } from "@automovie/film";
import type { IAutoMovieMeshMorphTarget } from "@automovie/interface";
import * as THREE from "three";

import type { ISparseMorphLayout } from "./ISparseMorphLayout";
import { SPARSE_MORPH_NORMAL_INDEX } from "./SPARSE_MORPH_NORMAL_INDEX";
import { createTableTexture } from "./createTableTexture";

/**
 * Pack sparse or dense morph targets of one region geometry into per-vertex
 * CSR GPU textures (#5149).
 *
 * Nonzero position deltas are stored in full `RGBA32F` `(dx, dy, dz, targetIndex)`
 * in ascending target-index order per vertex so GPU evaluation matches Three's
 * additive Float32 accumulation order bit-for-bit without expanding zero entries
 * across untouched vertices. Nonzero normal deltas are packed independently into
 * `RGBA16F` `(dnx, dny, dnz, targetIndex)` only when present, so targets with
 * `normals === null` allocate zero normal texels. Targets past
 * `SPARSE_MORPH_NORMAL_INDEX.limit` move the surface without turning its normals.
 */
export function buildSparseMorphLayout(
  supplied: readonly IAutoMovieMeshMorphTarget[],
  vertexCount: number,
): ISparseMorphLayout {
  const targets: readonly IAutoMovieMeshMorphTarget[] = supplied.length <= SPARSE_MORPH_NORMAL_INDEX.limit
    ? supplied
    : supplied.map((target, index): IAutoMovieMeshMorphTarget =>
        index < SPARSE_MORPH_NORMAL_INDEX.limit
          ? target
          : { ...target, normals: null },
      );
  const targetCount: number = targets.length;
  const names: string[] = new Array<string>(targetCount);
  const posCounts: Uint32Array = new Uint32Array(vertexCount);
  const normCounts: Uint32Array = new Uint32Array(vertexCount);
  const targetHasPos: Uint8Array = new Uint8Array(targetCount);
  const targetHasNorm: Uint8Array = new Uint8Array(targetCount);

  // Pass 1: count nonzero position and normal entries per vertex, hoisting
  // channel-presence branches outside the inner vertex loop.
  for (let t: number = 0; t < targetCount; ++t) {
    const target: IAutoMovieMeshMorphTarget = targets[t]!;
    names[t] = target.name;
    const indices: ArrayLike<number> | null = target.indices ?? null;
    const positions: ArrayLike<number> = target.positions;
    const normals: ArrayLike<number> | null = target.normals;
    const count: number = indices === null ? vertexCount : indices.length;
    let anyPos: boolean = false;
    let anyNorm: boolean = false;
    if (normals === null) {
      if (indices === null) {
        for (let k: number = 0; k < count; ++k) {
          const o: number = 3 * k;
          if (
            positions[o] !== 0 ||
            positions[o + 1] !== 0 ||
            positions[o + 2] !== 0
          ) {
            posCounts[k] = posCounts[k]! + 1;
            anyPos = true;
          }
        }
      } else {
        for (let k: number = 0; k < count; ++k) {
          const o: number = 3 * k;
          if (
            positions[o] !== 0 ||
            positions[o + 1] !== 0 ||
            positions[o + 2] !== 0
          ) {
            const v: number = indices[k]!;
            posCounts[v] = posCounts[v]! + 1;
            anyPos = true;
          }
        }
      }
    } else if (indices === null) {
      for (let k: number = 0; k < count; ++k) {
        const o: number = 3 * k;
        const posNz: boolean =
          positions[o] !== 0 ||
          positions[o + 1] !== 0 ||
          positions[o + 2] !== 0;
        const normNz: boolean =
          normals[o] !== 0 ||
          normals[o + 1] !== 0 ||
          normals[o + 2] !== 0;
        if (posNz) {
          posCounts[k] = posCounts[k]! + 1;
          anyPos = true;
        }
        if (normNz) {
          normCounts[k] = normCounts[k]! + 1;
          anyNorm = true;
        }
      }
    } else {
      for (let k: number = 0; k < count; ++k) {
        const o: number = 3 * k;
        const posNz: boolean =
          positions[o] !== 0 ||
          positions[o + 1] !== 0 ||
          positions[o + 2] !== 0;
        const normNz: boolean =
          normals[o] !== 0 ||
          normals[o + 1] !== 0 ||
          normals[o + 2] !== 0;
        if (posNz || normNz) {
          const v: number = indices[k]!;
          if (posNz) {
            posCounts[v] = posCounts[v]! + 1;
            anyPos = true;
          }
          if (normNz) {
            normCounts[v] = normCounts[v]! + 1;
            anyNorm = true;
          }
        }
      }
    }
    if (anyPos) targetHasPos[t] = 1;
    if (anyNorm) targetHasNorm[t] = 1;
  }

  // Prefix sums into padded texture backing arrays (single allocation per table).
  const offsetTexels: number = vertexCount + 1;
  const [posOffsetWidth, posOffsetHeight, posOffsetLayers]: readonly [number, number, number] =
    AutoMovieFilmMorphLayoutOperations.size(offsetTexels);
  const posOffsetBuffer: Uint32Array<ArrayBuffer> = new Uint32Array(
    posOffsetWidth * posOffsetHeight * posOffsetLayers,
  );
  let posRunning: number = 0;
  let normRunning: number = 0;
  for (let v: number = 0; v < vertexCount; ++v) {
    posOffsetBuffer[v] = posRunning;
    posRunning += posCounts[v]!;
    normRunning += normCounts[v]!;
  }
  posOffsetBuffer[vertexCount] = posRunning;
  const posEntryCount: number = posRunning;
  const normEntryCount: number = normRunning;
  const hasNormals: boolean = normEntryCount > 0;

  const [posEntryWidth, posEntryHeight, posEntryLayers]: readonly [number, number, number] =
    AutoMovieFilmMorphLayoutOperations.size(posEntryCount);
  const posEntries: Float32Array<ArrayBuffer> = new Float32Array(
    posEntryWidth * posEntryHeight * posEntryLayers * 4,
  );
  const posCursor: Uint32Array = new Uint32Array(
    posOffsetBuffer.subarray(0, vertexCount),
  );

  let normOffsetBuffer: Uint32Array<ArrayBuffer> | null = null;
  let normOffsetWidth: number = 0;
  let normOffsetHeight: number = 0;
  let normOffsetLayers: number = 0;
  let normEntries: Uint16Array<ArrayBuffer> | null = null;
  let normEntryWidth: number = 0;
  let normEntryHeight: number = 0;
  let normEntryLayers: number = 0;
  let normCursor: Uint32Array | null = null;

  if (hasNormals) {
    [normOffsetWidth, normOffsetHeight, normOffsetLayers] =
      AutoMovieFilmMorphLayoutOperations.size(offsetTexels);
    normOffsetBuffer =
      new Uint32Array(normOffsetWidth * normOffsetHeight * normOffsetLayers);
    let cursor: number = 0;
    for (let v: number = 0; v < vertexCount; ++v) {
      normOffsetBuffer[v] = cursor;
      cursor += normCounts[v]!;
    }
    normOffsetBuffer[vertexCount] = cursor;
    [normEntryWidth, normEntryHeight, normEntryLayers] =
      AutoMovieFilmMorphLayoutOperations.size(normEntryCount);
    normEntries =
      new Uint16Array(normEntryWidth * normEntryHeight * normEntryLayers * 4);
    normCursor = new Uint32Array(normOffsetBuffer.subarray(0, vertexCount));
  }

  // Pass 2: scatter nonzero deltas in ascending target-index order per vertex,
  // skipping targets or channels proven empty in Pass 1.
  for (let t: number = 0; t < targetCount; ++t) {
    const hasPos: boolean = targetHasPos[t] !== 0;
    const hasNorm: boolean = targetHasNorm[t] !== 0;
    if (!hasPos && !hasNorm) continue;
    const target: IAutoMovieMeshMorphTarget = targets[t]!;
    const indices: ArrayLike<number> | null = target.indices ?? null;
    const positions: ArrayLike<number> = target.positions;
    const normals: ArrayLike<number> | null = target.normals;
    const count: number = indices === null ? vertexCount : indices.length;
    if (
      !hasNorm ||
      normals === null ||
      normEntries === null ||
      normCursor === null
    ) {
      if (indices === null) {
        for (let k: number = 0; k < count; ++k) {
          const o: number = 3 * k;
          const dx: number = positions[o]!;
          const dy: number = positions[o + 1]!;
          const dz: number = positions[o + 2]!;
          if (dx !== 0 || dy !== 0 || dz !== 0) {
            const slot: number = posCursor[k]!;
            posCursor[k] = slot + 1;
            const dst: number = slot * 4;
            posEntries[dst] = dx;
            posEntries[dst + 1] = dy;
            posEntries[dst + 2] = dz;
            posEntries[dst + 3] = t;
          }
        }
      } else {
        for (let k: number = 0; k < count; ++k) {
          const o: number = 3 * k;
          const dx: number = positions[o]!;
          const dy: number = positions[o + 1]!;
          const dz: number = positions[o + 2]!;
          if (dx !== 0 || dy !== 0 || dz !== 0) {
            const v: number = indices[k]!;
            const slot: number = posCursor[v]!;
            posCursor[v] = slot + 1;
            const dst: number = slot * 4;
            posEntries[dst] = dx;
            posEntries[dst + 1] = dy;
            posEntries[dst + 2] = dz;
            posEntries[dst + 3] = t;
          }
        }
      }
    } else if (!hasPos) {
      const halfTarget: number = SPARSE_MORPH_NORMAL_INDEX.write(
        t,
        targetCount,
      );
      if (indices === null) {
        for (let k: number = 0; k < count; ++k) {
          const o: number = 3 * k;
          const dnx: number = normals[o]!;
          const dny: number = normals[o + 1]!;
          const dnz: number = normals[o + 2]!;
          if (dnx !== 0 || dny !== 0 || dnz !== 0) {
            const slot: number = normCursor[k]!;
            normCursor[k] = slot + 1;
            const dst: number = slot * 4;
            normEntries[dst] = THREE.DataUtils.toHalfFloat(dnx);
            normEntries[dst + 1] = THREE.DataUtils.toHalfFloat(dny);
            normEntries[dst + 2] = THREE.DataUtils.toHalfFloat(dnz);
            normEntries[dst + 3] = halfTarget;
          }
        }
      } else {
        for (let k: number = 0; k < count; ++k) {
          const o: number = 3 * k;
          const dnx: number = normals[o]!;
          const dny: number = normals[o + 1]!;
          const dnz: number = normals[o + 2]!;
          if (dnx !== 0 || dny !== 0 || dnz !== 0) {
            const v: number = indices[k]!;
            const slot: number = normCursor[v]!;
            normCursor[v] = slot + 1;
            const dst: number = slot * 4;
            normEntries[dst] = THREE.DataUtils.toHalfFloat(dnx);
            normEntries[dst + 1] = THREE.DataUtils.toHalfFloat(dny);
            normEntries[dst + 2] = THREE.DataUtils.toHalfFloat(dnz);
            normEntries[dst + 3] = halfTarget;
          }
        }
      }
    } else {
      const halfTarget: number = SPARSE_MORPH_NORMAL_INDEX.write(
        t,
        targetCount,
      );
      if (indices === null) {
        for (let k: number = 0; k < count; ++k) {
          const o: number = 3 * k;
          const dx: number = positions[o]!;
          const dy: number = positions[o + 1]!;
          const dz: number = positions[o + 2]!;
          const dnx: number = normals[o]!;
          const dny: number = normals[o + 1]!;
          const dnz: number = normals[o + 2]!;
          if (dx !== 0 || dy !== 0 || dz !== 0) {
            const slot: number = posCursor[k]!;
            posCursor[k] = slot + 1;
            const dst: number = slot * 4;
            posEntries[dst] = dx;
            posEntries[dst + 1] = dy;
            posEntries[dst + 2] = dz;
            posEntries[dst + 3] = t;
          }
          if (dnx !== 0 || dny !== 0 || dnz !== 0) {
            const slot: number = normCursor[k]!;
            normCursor[k] = slot + 1;
            const dst: number = slot * 4;
            normEntries[dst] = THREE.DataUtils.toHalfFloat(dnx);
            normEntries[dst + 1] = THREE.DataUtils.toHalfFloat(dny);
            normEntries[dst + 2] = THREE.DataUtils.toHalfFloat(dnz);
            normEntries[dst + 3] = halfTarget;
          }
        }
      } else {
        for (let k: number = 0; k < count; ++k) {
          const o: number = 3 * k;
          const dx: number = positions[o]!;
          const dy: number = positions[o + 1]!;
          const dz: number = positions[o + 2]!;
          const dnx: number = normals[o]!;
          const dny: number = normals[o + 1]!;
          const dnz: number = normals[o + 2]!;
          const posNz: boolean = dx !== 0 || dy !== 0 || dz !== 0;
          const normNz: boolean = dnx !== 0 || dny !== 0 || dnz !== 0;
          if (!posNz && !normNz) continue;
          const v: number = indices[k]!;
          if (posNz) {
            const slot: number = posCursor[v]!;
            posCursor[v] = slot + 1;
            const dst: number = slot * 4;
            posEntries[dst] = dx;
            posEntries[dst + 1] = dy;
            posEntries[dst + 2] = dz;
            posEntries[dst + 3] = t;
          }
          if (normNz) {
            const slot: number = normCursor[v]!;
            normCursor[v] = slot + 1;
            const dst: number = slot * 4;
            normEntries[dst] = THREE.DataUtils.toHalfFloat(dnx);
            normEntries[dst + 1] = THREE.DataUtils.toHalfFloat(dny);
            normEntries[dst + 2] = THREE.DataUtils.toHalfFloat(dnz);
            normEntries[dst + 3] = halfTarget;
          }
        }
      }
    }
  }

  const posOffsetTexture: THREE.DataArrayTexture = createTableTexture(
    posOffsetBuffer,
    [posOffsetWidth, posOffsetHeight, posOffsetLayers],
    THREE.RedIntegerFormat,
    THREE.UnsignedIntType,
  );
  const posEntryTexture: THREE.DataArrayTexture = createTableTexture(
    posEntries,
    [posEntryWidth, posEntryHeight, posEntryLayers],
    THREE.RGBAFormat,
    THREE.FloatType,
  );
  const normOffsetTexture: THREE.DataArrayTexture | null =
    hasNormals && normOffsetBuffer !== null
      ? createTableTexture(
          normOffsetBuffer,
          [normOffsetWidth, normOffsetHeight, normOffsetLayers],
          THREE.RedIntegerFormat,
          THREE.UnsignedIntType,
        )
      : null;
  const normEntryTexture: THREE.DataArrayTexture | null =
    hasNormals && normEntries !== null
      ? createTableTexture(
          normEntries,
          [normEntryWidth, normEntryHeight, normEntryLayers],
          THREE.RGBAFormat,
          THREE.HalfFloatType,
        )
      : null;

  const bytes: number =
    posOffsetWidth * posOffsetHeight * posOffsetLayers * 4 +
    posEntryWidth * posEntryHeight * posEntryLayers * 16 +
    (hasNormals
      ? normOffsetWidth * normOffsetHeight * normOffsetLayers * 4 +
        normEntryWidth * normEntryHeight * normEntryLayers * 8
      : 0);

  let disposed: boolean = false;
  return {
    names,
    vertexCount,
    targetCount,
    posOffsets: posOffsetBuffer.subarray(0, offsetTexels),
    posEntries,
    posEntryCount,
    posOffsetTexture,
    posOffsetSize: new THREE.Vector3(posOffsetWidth, posOffsetHeight, posOffsetLayers),
    posEntryTexture,
    posEntrySize: new THREE.Vector3(posEntryWidth, posEntryHeight, posEntryLayers),
    hasNormals,
    normOffsets:
      normOffsetBuffer === null
        ? null
        : normOffsetBuffer.subarray(0, offsetTexels),
    normEntries,
    normEntryCount,
    normOffsetTexture,
    normOffsetSize: hasNormals
      ? new THREE.Vector3(normOffsetWidth, normOffsetHeight, normOffsetLayers)
      : null,
    normEntryTexture,
    normEntrySize: hasNormals
      ? new THREE.Vector3(normEntryWidth, normEntryHeight, normEntryLayers)
      : null,
    textureCount: hasNormals ? 4 : 2,
    bytes,
    version: 0,
    dispose: (): void => {
      if (disposed) return;
      disposed = true;
      posOffsetTexture.dispose();
      posEntryTexture.dispose();
      normOffsetTexture?.dispose();
      normEntryTexture?.dispose();
    },
  };
}
