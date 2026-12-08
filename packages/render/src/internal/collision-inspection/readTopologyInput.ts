import * as THREE from "three";

import { isInterleavedBufferAttribute } from "../three-kinds/isInterleavedBufferAttribute";
import type { ITopologyInput } from "./ITopologyInput";

/**
 * Snapshot the buffer references, versions and draw range that determine a
 * geometry's drawn triangles and local box.
 */
export function readTopologyInput(
  geometry: THREE.BufferGeometry,
): ITopologyInput | null {
  const positions:
    | THREE.BufferAttribute
    | THREE.InterleavedBufferAttribute
    | undefined = geometry.getAttribute("position");
  if (positions === undefined) return null;
  const index: THREE.BufferAttribute | null = geometry.getIndex();
  const interleaved: THREE.InterleavedBufferAttribute | undefined =
    isInterleavedBufferAttribute(positions) ? positions : undefined;
  return {
    positions,
    positionArray: positions.array,
    positionsVersion:
      interleaved?.data.version ?? (positions as THREE.BufferAttribute).version,
    positionStride: interleaved?.data.stride,
    positionOffset: interleaved?.offset,
    positionCount: positions.count,
    positionItemSize: positions.itemSize,
    positionNormalized: positions.normalized,
    index,
    indexArray: index?.array,
    indexVersion: index?.version,
    indexCount: index?.count,
    indexItemSize: index?.itemSize,
    indexNormalized: index?.normalized,
    start: geometry.drawRange.start,
    count: geometry.drawRange.count,
  };
}
