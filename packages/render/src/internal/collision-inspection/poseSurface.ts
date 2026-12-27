import {
  AutoMovieGeometryMeshQueryHierarchyOperations,
  AutoMovieGeometrySingleRounding,
} from "@automovie/geometry";
import { AutoMoviePhysicsSurfaceCrossing } from "@automovie/physics";
import * as THREE from "three";

import type { ICollisionTopology } from "./ICollisionTopology";
import type { IHierarchy } from "./IHierarchy";
import type { IPosedSurface } from "./IPosedSurface";
import { POSED_CROSSING } from "./POSED_CROSSING";
import { POSED_TRIANGLES } from "./POSED_TRIANGLES";
import { buildTriangleHierarchy } from "./buildTriangleHierarchy";
import { readCrossingShape } from "./readCrossingShape";
import { readRigidTopologyCache } from "./readRigidTopologyCache";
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
  let hierarchy: IHierarchy | undefined;
  let crossing: AutoMoviePhysicsSurfaceCrossing.ISurface | undefined;
  return {
    ...positioned,
    drawn: new Uint32Array(drawn),
    error: slack,
    closed: topology.closed,
    bounds,
    [POSED_TRIANGLES]: (): IHierarchy =>
      (hierarchy ??= reuseLocal
        ? AutoMovieGeometryMeshQueryHierarchyOperations.refitMeshQueryHierarchy(
            readRigidTopologyCache(topology).hierarchy(),
            (entry) => triangleEntry(positioned, entry.ordinal),
          )
        : buildTriangleHierarchy(positioned)),
    [POSED_CROSSING]: (): AutoMoviePhysicsSurfaceCrossing.ISurface =>
      (crossing ??= AutoMoviePhysicsSurfaceCrossing.place({
        shape: readCrossingShape(topology),
        frame: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0],
        positions: flatten(values),
      })),
    ...(labels === undefined ? {} : { label: labels }),
  };
}

function flatten(values: readonly THREE.Vector3[]): Float64Array {
  const positions: Float64Array = new Float64Array(3 * values.length);
  for (const [vertex, value] of values.entries()) value.toArray(positions, 3 * vertex);
  return positions;
}
