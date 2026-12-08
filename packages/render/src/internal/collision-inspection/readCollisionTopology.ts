import * as THREE from "three";

import type { IBoundGeometry } from "./IBoundGeometry";
import type { ICollisionTopology } from "./ICollisionTopology";
import type { IReadTopology } from "./IReadTopology";
import type { ITopologyInput } from "./ITopologyInput";
import { TOPOLOGY } from "./TOPOLOGY";
import { extract } from "./extract";
import { readTopologyInput } from "./readTopologyInput";

/**
 * Read the drawn triangles, local bounds and closure of the current geometry.
 * A producer binding reuses the latest reading until its buffers, versions
 * or draw range change.
 */
export function readCollisionTopology(
  geometry: THREE.BufferGeometry,
): ICollisionTopology | null {
  const input: ITopologyInput | null = readTopologyInput(geometry);
  if (input === null) return null;
  const bound: IBoundGeometry = geometry;
  const read: IReadTopology | undefined = bound[TOPOLOGY];
  return read === undefined ? extract(input) : read(input);
}
