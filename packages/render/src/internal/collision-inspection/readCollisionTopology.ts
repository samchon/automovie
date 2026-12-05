import * as THREE from "three";
import { AutoMovieRenderThreeKind } from "../../scene/AutoMovieRenderThreeKind";
import type { ICollisionTopology } from "./ICollisionTopology";
import type { ITopologyInput } from "./ITopologyInput";
import type { IBoundGeometry } from "./IBoundGeometry";
import type { IReadTopology } from "./IReadTopology";
import { TOPOLOGY } from "./TOPOLOGY";
import { extract } from "./extract";

/**
 * Read the drawn triangles, local bounds and closure of the current geometry.
 * A producer binding reuses the latest reading until its buffers, versions
 * or draw range change.
 */
export function readCollisionTopology(
  geometry: THREE.BufferGeometry,
): ICollisionTopology | null {
  const positions:
    | THREE.BufferAttribute
    | THREE.InterleavedBufferAttribute
    | undefined = geometry.getAttribute("position");
  if (positions === undefined) return null;
  const index: THREE.BufferAttribute | null = geometry.getIndex();
  const interleaved: THREE.InterleavedBufferAttribute | undefined =
    AutoMovieRenderThreeKind.isInterleavedBufferAttribute(positions)
      ? positions
      : undefined;
  const input: ITopologyInput = {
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
  const bound: IBoundGeometry = geometry;
  const read: IReadTopology | undefined = bound[TOPOLOGY];
  return read === undefined ? extract(input) : read(input);
}
