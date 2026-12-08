import * as THREE from "three";

import type { ICollisionTopology } from "./ICollisionTopology";
import type { ICollisionTriangleSurface } from "./ICollisionTriangleSurface";
import type { IDrawnEdges } from "./IDrawnEdges";
import type { IRigidTopologyCache } from "./IRigidTopologyCache";
import type { ITriangleHierarchy } from "./ITriangleHierarchy";
import { RIGID_TOPOLOGY_CACHES } from "./RIGID_TOPOLOGY_CACHES";
import { buildDrawnEdges } from "./buildDrawnEdges";
import { buildSurfaceComponents } from "./buildSurfaceComponents";
import { buildTriangleHierarchy } from "./buildTriangleHierarchy";
import { hasDirectedCycle } from "./hasDirectedCycle";

/**
 * Return the lazy local-space topology cache (BVH structure, components, edges
 * and exact rest-space directed-cycle proof) for a rigid `ICollisionTopology`.
 */
export function readRigidTopologyCache(
  topology: ICollisionTopology,
): {
  readonly surface: () => ICollisionTriangleSurface;
  readonly hierarchy: () => ITriangleHierarchy;
  readonly components: () => Uint32Array;
  readonly edges: () => IDrawnEdges;
  readonly directedCycle: () => boolean;
} {
  let cache: IRigidTopologyCache | undefined =
    RIGID_TOPOLOGY_CACHES.get(topology);
  if (cache === undefined) {
    cache = {};
    RIGID_TOPOLOGY_CACHES.set(topology, cache);
  }
  const entry: IRigidTopologyCache = cache;
  function readLocalSurface(): ICollisionTriangleSurface {
    if (entry.localSurface !== undefined) return entry.localSurface;
    const values: THREE.Vector3[] = Array.from(
      { length: topology.positions.count },
      (_: unknown, i: number): THREE.Vector3 =>
        new THREE.Vector3().fromBufferAttribute(topology.positions, i),
    );
    return (entry.localSurface = { values, triangles: topology.triangles });
  }
  return {
    surface: readLocalSurface,
    hierarchy: (): ITriangleHierarchy =>
      (entry.localHierarchy ??= buildTriangleHierarchy(readLocalSurface())),
    components: (): Uint32Array =>
      (entry.localComponents ??= buildSurfaceComponents(
        topology.triangles,
        topology.positions.count,
      )),
    edges: (): IDrawnEdges =>
      (entry.localEdges ??= buildDrawnEdges(topology.triangles)),
    directedCycle: (): boolean =>
      (entry.localDirectedCycle ??= hasDirectedCycle(readLocalSurface())),
  };
}
