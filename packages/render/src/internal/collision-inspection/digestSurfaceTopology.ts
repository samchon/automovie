import type * as THREE from "three";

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
    const stored: Float64Array = new Float64Array(position.count * 3);
    for (let i: number = 0; i < position.count; ++i) {
      stored[i * 3] = position.getX(i);
      stored[i * 3 + 1] = position.getY(i);
      stored[i * 3 + 2] = position.getZ(i);
    }
    bytes = new Uint8Array(stored.buffer);
  } else {
    const stored: Uint32Array = new Uint32Array(source.count + 1);
    stored[0] = position.count;
    for (let i: number = 0; i < source.count; ++i)
      stored[i + 1] = source.getX(i);
    bytes = new Uint8Array(stored.buffer);
  }
  return digestRasterBytes(bytes);
}
