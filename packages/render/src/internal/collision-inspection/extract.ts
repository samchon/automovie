import * as THREE from "three";

import type { ICollisionTopology } from "./ICollisionTopology";
import type { ITopologyInput } from "./ITopologyInput";
import type { ITriangleReading } from "./ITriangleReading";
import { readTriangleConnectivity } from "./readTriangleConnectivity";

/**
 * Read the drawn triangles of a resident geometry inside its draw range.
 *
 * @param before The latest reading of the triangles of the same geometry.
 */
export function extract(
  input: ITopologyInput,
  before?: ITriangleReading,
): ICollisionTopology | null {
  const { positions, index }: ITopologyInput = input;
  if (positions.itemSize !== 3 || positions.normalized || positions.count <= 0)
    return null;
  const total: number = index?.count ?? positions.count;
  const start: number = Math.max(0, input.start);
  const end: number = Math.min(total, start + input.count);
  if (end <= start || (end - start) % 3 !== 0 || start % 3 !== 0) return null;
  const reading: ITriangleReading = readTriangleConnectivity(
    index,
    start,
    end,
    before,
  );
  const { triangles, vertices, closes } = reading.connectivity;
  const bounds: THREE.Box3 = new THREE.Box3();
  const point: THREE.Vector3 = new THREE.Vector3();
  for (const vertex of vertices) {
    if (vertex >= positions.count) return null;
    bounds.expandByPoint(point.fromBufferAttribute(positions, vertex));
  }
  return {
    positions,
    triangles,
    bounds,
    closed: closes(positions, bounds),
    reading,
  };
}
