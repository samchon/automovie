import {
  AutoMovieGeometryMeshQueryHierarchyOperations,
  AutoMovieGeometrySingleRounding,
} from "@automovie/geometry";
import * as THREE from "three";

import type { ICollisionTopology } from "./ICollisionTopology";
import type { IDrawnEdges } from "./IDrawnEdges";
import type { IPosedSurface } from "./IPosedSurface";
import type { ITriangleHierarchy } from "./ITriangleHierarchy";
import { POSED_COMPONENTS } from "./POSED_COMPONENTS";
import { POSED_EDGES } from "./POSED_EDGES";
import { POSED_TRIANGLES } from "./POSED_TRIANGLES";
import { POSED_WINDING } from "./POSED_WINDING";
import { buildDrawnEdges } from "./buildDrawnEdges";
import { buildSurfaceComponents } from "./buildSurfaceComponents";
import { buildTriangleHierarchy } from "./buildTriangleHierarchy";
import { countCrossings } from "./countCrossings";
import { prepareCollisionWindingRay } from "./prepareCollisionWindingRay";
import { readRigidTopologyCache } from "./readRigidTopologyCache";
import { safeCoordinates } from "./safeCoordinates";
import { triangleEntry } from "./triangleEntry";

/**
 * Pose every vertex, keep nondegenerate drawn triangles and their vertices.
 */
export function poseSurface(
  topology: ICollisionTopology,
  pose: (vertex: number, target: THREE.Vector3) => THREE.Vector3,
  error: number,
  labels: ((vertex: number) => string | undefined) | undefined,
  rigid: boolean = false,
): IPosedSurface {
  const values: THREE.Vector3[] = Array.from(
    { length: topology.positions.count },
    (_: unknown, i: number): THREE.Vector3 => pose(i, new THREE.Vector3()),
  );
  let scale: number = 0;
  for (const p of values)
    scale = Math.max(scale, Math.abs(p.x), Math.abs(p.y), Math.abs(p.z));
  const slack: number = error + AutoMovieGeometrySingleRounding.reach(scale);
  const triangles: number[] = [];
  const drawn: Set<number> = new Set();
  const ab: THREE.Vector3 = new THREE.Vector3();
  const ac: THREE.Vector3 = new THREE.Vector3();
  const cross: THREE.Vector3 = new THREE.Vector3();
  for (let i: number = 0; i < topology.triangles.length; i += 3) {
    const a: number = topology.triangles[i]!;
    const b: number = topology.triangles[i + 1]!;
    const c: number = topology.triangles[i + 2]!;
    ab.subVectors(values[b]!, values[a]!);
    ac.subVectors(values[c]!, values[a]!);
    if (
      cross.crossVectors(ab, ac).length() <=
      2 * slack * (ab.length() + ac.length() + 2 * slack)
    )
      continue;
    triangles.push(a, b, c);
    drawn.add(a);
    drawn.add(b);
    drawn.add(c);
  }
  const bounds: THREE.Box3 = new THREE.Box3();
  for (const vertex of drawn) bounds.expandByPoint(values[vertex]!);
  const posedTriangles: Uint32Array = new Uint32Array(triangles);
  const positioned = { values, triangles: posedTriangles };
  const reuseLocal: boolean =
    rigid && posedTriangles.length === topology.triangles.length;
  const localCache = reuseLocal ? readRigidTopologyCache(topology) : undefined;
  let edges: IDrawnEdges | undefined;
  let hierarchy: ITriangleHierarchy | undefined;
  let winding: ReturnType<typeof prepareCollisionWindingRay> | null;
  let components: Uint32Array | undefined;
  const readTriangles = (): ITriangleHierarchy => {
    if (hierarchy !== undefined) return hierarchy;
    if (localCache !== undefined)
      return (hierarchy = AutoMovieGeometryMeshQueryHierarchyOperations.refitMeshQueryHierarchy(
        localCache.hierarchy(),
        (entry) => triangleEntry(positioned, entry.ordinal),
      ));
    return (hierarchy = buildTriangleHierarchy(positioned));
  };
  return {
    ...positioned,
    drawn: new Uint32Array(drawn),
    error: slack,
    closed: topology.closed,
    bounds,
    [POSED_EDGES]: (): IDrawnEdges =>
      (edges ??=
        localCache !== undefined
          ? localCache.edges()
          : buildDrawnEdges(posedTriangles)),
    [POSED_TRIANGLES]: readTriangles,
    [POSED_WINDING]: () => {
      if (hierarchy === undefined) return undefined;
      if (winding === undefined) {
        if (
          localCache !== undefined &&
          !bounds.isEmpty() &&
          safeCoordinates(bounds.min) &&
          safeCoordinates(bounds.max) &&
          localCache.directedCycle()
        ) {
          const tree: ITriangleHierarchy = hierarchy;
          winding = (point): number | undefined =>
            safeCoordinates(point)
              ? countCrossings(positioned, tree, point)
              : undefined;
        } else
          winding = prepareCollisionWindingRay(positioned, hierarchy) ?? null;
      }
      return winding ?? undefined;
    },
    [POSED_COMPONENTS]: (): Uint32Array =>
      (components ??=
        localCache !== undefined
          ? localCache.components()
          : buildSurfaceComponents(posedTriangles, values.length)),
    ...(labels === undefined ? {} : { label: labels }),
  };
}
