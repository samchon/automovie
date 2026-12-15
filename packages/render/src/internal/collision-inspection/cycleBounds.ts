import * as THREE from "three";

import type { IAutoMovieRenderFormationCycle } from "../../scene/formation/IAutoMovieRenderFormationCycle";
import type { IAutoMovieRenderFormationCycleTake } from "../../scene/formation/IAutoMovieRenderFormationCycleTake";
import { readFormationCycleMatrix } from "../formation-instancing/readFormationCycleMatrix";
import type { ICollisionTopology } from "./ICollisionTopology";

/**
 * Linear mixes of two samples keep each point inside their segment, so the
 * samples bound every phase.
 */
export function cycleBounds(
  geometry: THREE.BufferGeometry,
  topology: ICollisionTopology,
  cycle: IAutoMovieRenderFormationCycle,
  take: IAutoMovieRenderFormationCycleTake,
): THREE.Box3 | null {
  const parts:
    | THREE.BufferAttribute
    | THREE.InterleavedBufferAttribute
    | undefined = geometry.getAttribute("automoviePart");
  let result: THREE.Box3 | null = null;
  if (parts !== undefined) {
    const rest: Map<number, THREE.Box3> = new Map();
    const point: THREE.Vector3 = new THREE.Vector3();
    for (const vertex of topology.triangles) {
      const part: number = parts.getX(vertex);
      let box: THREE.Box3 | undefined = rest.get(part);
      if (box === undefined) rest.set(part, (box = new THREE.Box3()));
      box.expandByPoint(point.fromBufferAttribute(topology.positions, vertex));
    }
    result = new THREE.Box3();
    for (const [part, box] of rest)
      for (let sample: number = 0; sample < cycle.samples; ++sample)
        result.union(
          box.clone().applyMatrix4(
            readFormationCycleMatrix({
              matrices: take.matrices,
              part,
              samples: cycle.samples,
              sample,
            }),
          ),
        );
  }
  return result;
}
