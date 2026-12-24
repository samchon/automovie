import * as THREE from "three";

import type { ISparseMorphLayout } from "./ISparseMorphLayout";
import type { ISparseMorphTable } from "./ISparseMorphTable";
import { createTableTexture } from "./createTableTexture";

/**
 * Give the filled tables of a geometry their textures, which the layout owns
 * until it is disposed.
 *
 * @param names The targets in the order that the entries name them by.
 * @param positions The table of the position deltas.
 * @param normals The table of the normal deltas, or null without any.
 */
export function createSparseMorphLayout(
  names: readonly string[],
  vertexCount: number,
  positions: ISparseMorphTable<Float32Array>,
  normals: ISparseMorphTable<Uint16Array> | null,
): ISparseMorphLayout {
  const posOffsetTexture: THREE.DataArrayTexture = createTableTexture(
    positions.offsets,
    positions.offsetSize,
    THREE.RedIntegerFormat,
    THREE.UnsignedIntType,
  );
  const posEntryTexture: THREE.DataArrayTexture = createTableTexture(
    positions.entries,
    positions.entrySize,
    THREE.RGBAFormat,
    THREE.FloatType,
  );
  const normOffsetTexture: THREE.DataArrayTexture | null =
    normals === null
      ? null
      : createTableTexture(
          normals.offsets,
          normals.offsetSize,
          THREE.RedIntegerFormat,
          THREE.UnsignedIntType,
        );
  const normEntryTexture: THREE.DataArrayTexture | null =
    normals === null
      ? null
      : createTableTexture(
          normals.entries,
          normals.entrySize,
          THREE.RGBAFormat,
          THREE.HalfFloatType,
        );
  let disposed: boolean = false;
  return {
    names,
    vertexCount,
    targetCount: names.length,
    posOffsets: positions.offsets.subarray(0, vertexCount + 1),
    posEntries: positions.entries,
    posEntryCount: positions.entryCount,
    posOffsetTexture,
    posOffsetSize: new THREE.Vector3(...positions.offsetSize),
    posEntryTexture,
    posEntrySize: new THREE.Vector3(...positions.entrySize),
    hasNormals: normals !== null,
    normOffsets: normals?.offsets.subarray(0, vertexCount + 1) ?? null,
    normEntries: normals?.entries ?? null,
    normEntryCount: normals?.entryCount ?? 0,
    normOffsetTexture,
    normOffsetSize:
      normals === null ? null : new THREE.Vector3(...normals.offsetSize),
    normEntryTexture,
    normEntrySize:
      normals === null ? null : new THREE.Vector3(...normals.entrySize),
    textureCount: normals === null ? 2 : 4,
    bytes:
      positions.offsets.byteLength +
      positions.entries.byteLength +
      (normals === null
        ? 0
        : normals.offsets.byteLength + normals.entries.byteLength),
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
