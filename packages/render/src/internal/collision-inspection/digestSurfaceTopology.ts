import * as THREE from "three";

import { digestRasterBytes } from "../raster-processing/digestRasterBytes";

/**
 * Digest the connectivity a surface point depends on: the vertex count and the
 * stored triangle indices, or the stored positions of a geometry without an
 * index.
 *
 * Moving vertices keeps an indexed geometry's digest; welding, cutting or
 * remeshing changes it.
 */
export function digestSurfaceTopology(geometry: THREE.BufferGeometry): string {
  const position: THREE.BufferAttribute | THREE.InterleavedBufferAttribute =
    geometry.getAttribute("position");
  const source: THREE.BufferAttribute | THREE.InterleavedBufferAttribute =
    geometry.index ?? position;

  let bytes: Uint8Array;
  if (source === position) {
    const count: number = position.count;
    const stored: Float64Array = new Float64Array(count * 3);
    if (
      !(position instanceof THREE.InterleavedBufferAttribute) &&
      position.itemSize === 3 &&
      !position.normalized
    ) {
      const array: THREE.TypedArray = position.array;
      const total: number = count * 3;
      for (let i: number = 0; i < total; ++i) stored[i] = array[i]!;
    } else {
      for (let i: number = 0; i < count; ++i) {
        stored[i * 3] = position.getX(i);
        stored[i * 3 + 1] = position.getY(i);
        stored[i * 3 + 2] = position.getZ(i);
      }
    }
    bytes = new Uint8Array(stored.buffer);
  } else {
    const count: number = source.count;
    const stored: Uint32Array = new Uint32Array(count + 1);
    stored[0] = position.count;
    if (
      !(source instanceof THREE.InterleavedBufferAttribute) &&
      source.itemSize === 1 &&
      !source.normalized
    ) {
      const array: THREE.TypedArray = source.array;
      for (let i: number = 0; i < count; ++i) stored[i + 1] = array[i]!;
    } else {
      for (let i: number = 0; i < count; ++i) stored[i + 1] = source.getX(i);
    }
    bytes = new Uint8Array(stored.buffer);
  }
  return digestRasterBytes(bytes);
}
