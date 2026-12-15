import * as THREE from "three";

import type { ISparseMorphLayout } from "./ISparseMorphLayout";
import { computeSparseMorphTextureSize } from "./computeSparseMorphTextureSize";

/**
 * Rebuild an owned CSR sparse GPU morph layout for a geometry expanded by
 * `toNonIndexed()` (when `indices !== null`) or shallow-cloned from a
 * non-indexed geometry (`indices === null`), such as `applyWearShading`
 * (#5149).
 *
 * Each corner vertex `c` inherits the exact ascending-target position and
 * optional normal CSR entries of its source vertex `v = indices ? indices[c] : c`
 * in freshly owned GPU textures, so disposing the intermediate indexed
 * geometry never releases textures still bound to the worn geometry.
 */
export function expandSparseMorphLayout(
  source: ISparseMorphLayout,
  indices: ArrayLike<number> | null,
): ISparseMorphLayout {
  const vertexCount: number =
    indices === null ? source.vertexCount : indices.length;
  const offsetTexels: number = vertexCount + 1;

  const [posOffsetWidth, posOffsetHeight]: readonly [number, number] =
    computeSparseMorphTextureSize(offsetTexels);
  const posOffsetBuffer: Uint32Array<ArrayBuffer> = new Uint32Array(
    posOffsetWidth * posOffsetHeight,
  );
  const srcPosOffsets: Uint32Array = source.posOffsets;
  const srcPosEntries: Float32Array = source.posEntries;
  let posRunning: number = 0;
  for (let c: number = 0; c < vertexCount; ++c) {
    posOffsetBuffer[c] = posRunning;
    const v: number = indices === null ? c : indices[c]!;
    posRunning += srcPosOffsets[v + 1]! - srcPosOffsets[v]!;
  }
  posOffsetBuffer[vertexCount] = posRunning;
  const posEntryCount: number = posRunning;

  const [posEntryWidth, posEntryHeight]: readonly [number, number] =
    computeSparseMorphTextureSize(posEntryCount);
  const posEntries: Float32Array<ArrayBuffer> = new Float32Array(
    posEntryWidth * posEntryHeight * 4,
  );
  for (let c: number = 0; c < vertexCount; ++c) {
    const v: number = indices === null ? c : indices[c]!;
    const srcStart: number = srcPosOffsets[v]!;
    const srcEnd: number = srcPosOffsets[v + 1]!;
    if (srcStart === srcEnd) continue;
    const dstStart: number = posOffsetBuffer[c]!;
    posEntries.set(
      srcPosEntries.subarray(srcStart * 4, srcEnd * 4),
      dstStart * 4,
    );
  }

  let normOffsetBuffer: Uint32Array<ArrayBuffer> | null = null;
  let normOffsetWidth: number = 0;
  let normOffsetHeight: number = 0;
  let normEntries: Uint16Array<ArrayBuffer> | null = null;
  let normEntryWidth: number = 0;
  let normEntryHeight: number = 0;
  let normEntryCount: number = 0;
  let hasNormals: boolean = false;

  if (
    source.hasNormals &&
    source.normOffsets !== null &&
    source.normEntries !== null
  ) {
    const srcNormOffsets: Uint32Array = source.normOffsets;
    const srcNormEntries: Uint16Array = source.normEntries;
    let normRunning: number = 0;
    for (let c: number = 0; c < vertexCount; ++c) {
      const v: number = indices === null ? c : indices[c]!;
      normRunning += srcNormOffsets[v + 1]! - srcNormOffsets[v]!;
    }
    normEntryCount = normRunning;
    hasNormals = normEntryCount > 0;
    if (hasNormals) {
      [normOffsetWidth, normOffsetHeight] =
        computeSparseMorphTextureSize(offsetTexels);
      normOffsetBuffer = new Uint32Array(normOffsetWidth * normOffsetHeight);
      let cursor: number = 0;
      for (let c: number = 0; c < vertexCount; ++c) {
        normOffsetBuffer[c] = cursor;
        const v: number = indices === null ? c : indices[c]!;
        cursor += srcNormOffsets[v + 1]! - srcNormOffsets[v]!;
      }
      normOffsetBuffer[vertexCount] = cursor;
      [normEntryWidth, normEntryHeight] =
        computeSparseMorphTextureSize(normEntryCount);
      normEntries = new Uint16Array(normEntryWidth * normEntryHeight * 4);
      for (let c: number = 0; c < vertexCount; ++c) {
        const v: number = indices === null ? c : indices[c]!;
        const srcStart: number = srcNormOffsets[v]!;
        const srcEnd: number = srcNormOffsets[v + 1]!;
        if (srcStart === srcEnd) continue;
        const dstStart: number = normOffsetBuffer[c]!;
        normEntries.set(
          srcNormEntries.subarray(srcStart * 4, srcEnd * 4),
          dstStart * 4,
        );
      }
    }
  }

  const posOffsetTexture: THREE.DataTexture = createDataTexture(
    posOffsetBuffer,
    posOffsetWidth,
    posOffsetHeight,
    THREE.RedIntegerFormat,
    THREE.UnsignedIntType,
  );
  const posEntryTexture: THREE.DataTexture = createDataTexture(
    posEntries,
    posEntryWidth,
    posEntryHeight,
    THREE.RGBAFormat,
    THREE.FloatType,
  );
  const normOffsetTexture: THREE.DataTexture | null =
    hasNormals && normOffsetBuffer !== null
      ? createDataTexture(
          normOffsetBuffer,
          normOffsetWidth,
          normOffsetHeight,
          THREE.RedIntegerFormat,
          THREE.UnsignedIntType,
        )
      : null;
  const normEntryTexture: THREE.DataTexture | null =
    hasNormals && normEntries !== null
      ? createDataTexture(
          normEntries,
          normEntryWidth,
          normEntryHeight,
          THREE.RGBAFormat,
          THREE.HalfFloatType,
        )
      : null;

  const bytes: number =
    posOffsetWidth * posOffsetHeight * 4 +
    posEntryWidth * posEntryHeight * 16 +
    (hasNormals
      ? normOffsetWidth * normOffsetHeight * 4 +
        normEntryWidth * normEntryHeight * 8
      : 0);

  let disposed: boolean = false;
  return {
    names: [...source.names],
    vertexCount,
    targetCount: source.targetCount,
    posOffsets: posOffsetBuffer.subarray(0, offsetTexels),
    posEntries,
    posEntryCount,
    posOffsetTexture,
    posOffsetSize: new THREE.Vector2(posOffsetWidth, posOffsetHeight),
    posEntryTexture,
    posEntrySize: new THREE.Vector2(posEntryWidth, posEntryHeight),
    hasNormals,
    normOffsets:
      normOffsetBuffer === null
        ? null
        : normOffsetBuffer.subarray(0, offsetTexels),
    normEntries,
    normEntryCount,
    normOffsetTexture,
    normOffsetSize: hasNormals
      ? new THREE.Vector2(normOffsetWidth, normOffsetHeight)
      : null,
    normEntryTexture,
    normEntrySize: hasNormals
      ? new THREE.Vector2(normEntryWidth, normEntryHeight)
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

function createDataTexture(
  data: THREE.TypedArray,
  width: number,
  height: number,
  format: THREE.PixelFormat,
  type: THREE.TextureDataType,
): THREE.DataTexture {
  const texture: THREE.DataTexture = new THREE.DataTexture(
    data,
    width,
    height,
    format,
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
