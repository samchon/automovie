import * as THREE from "three";

import type { ICollisionTopology } from "./ICollisionTopology";
import type { ICollisionTriangleSurface } from "./ICollisionTriangleSurface";
import type { IDrawnEdges } from "./IDrawnEdges";
import type { IRigidTopologyCache } from "./IRigidTopologyCache";
import type { ITriangleHierarchy } from "./ITriangleHierarchy";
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
  readonly representatives: () => Float64Array;
  readonly edges: () => IDrawnEdges;
  readonly directedCycle: () => boolean;
} {
  const entry: IRigidTopologyCache = (topology.rigidCache ??= {});
  function readLocalSurface(): ICollisionTriangleSurface {
    if (entry.localSurface !== undefined) return entry.localSurface;
    const values: THREE.Vector3[] = Array.from(
      { length: topology.positions.count },
      (_: unknown, i: number): THREE.Vector3 =>
        new THREE.Vector3().fromBufferAttribute(topology.positions, i),
    );
    return (entry.localSurface = { values, triangles: topology.triangles });
  }
  function readComponents(): Uint32Array {
    return (entry.localComponents ??= buildSurfaceComponents(
      topology.triangles,
      topology.positions.count,
    ));
  }
  return {
    surface: readLocalSurface,
    hierarchy: (): ITriangleHierarchy =>
      (entry.localHierarchy ??= buildTriangleHierarchy(readLocalSurface())),
    components: readComponents,
    representatives: (): Float64Array => {
      if (entry.localRepresentatives !== undefined)
        return entry.localRepresentatives;
      const components: Uint32Array = readComponents();
      const points: Float64Array = new Float64Array(3 * components.length);
      const point: THREE.Vector3 = new THREE.Vector3();
      for (let i: number = 0; i < components.length; ++i)
        point.fromBufferAttribute(topology.positions, components[i]!).toArray(points, 3 * i);
      return (entry.localRepresentatives = points);
    },
    edges: (): IDrawnEdges =>
      (entry.localEdges ??= buildDrawnEdges(topology.triangles)),
    directedCycle: (): boolean =>
      (entry.localDirectedCycle ??= hasDirectedCycle(readLocalSurface())),
  };
}
