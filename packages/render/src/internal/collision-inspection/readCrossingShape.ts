import { AutoMoviePhysicsSurfaceCrossing } from "@automovie/physics";
import * as THREE from "three";

import type { ICollisionTopology } from "./ICollisionTopology";
import type { IRigidTopologyCache } from "./IRigidTopologyCache";

/** The drawn triangles of a geometry as physics takes them, made once for all of its places. */
export function readCrossingShape(
  topology: ICollisionTopology,
): AutoMoviePhysicsSurfaceCrossing.IShape {
  const cache: IRigidTopologyCache = (topology.rigidCache ??= {});
  if (cache.crossing !== undefined) return cache.crossing;
  const { positions: vertices, triangles: indices, closed }: ICollisionTopology = topology;
  const positions: Float64Array = new Float64Array(3 * vertices.count);
  const point: THREE.Vector3 = new THREE.Vector3();
  for (let i: number = 0; i < vertices.count; ++i)
    point.fromBufferAttribute(vertices, i).toArray(positions, 3 * i);
  return (cache.crossing = AutoMoviePhysicsSurfaceCrossing.prepareShape({
    positions,
    indices,
    closed,
  }));
}
