import * as THREE from "three";

import type { IAutoMovieRenderFormationCycle } from "../../scene/formation/IAutoMovieRenderFormationCycle";
import type { IAutoMovieRenderFormationCycleTake } from "../../scene/formation/IAutoMovieRenderFormationCycleTake";
import { readCycleInfluences } from "../formation-instancing/readCycleInfluences";
import { readFormationCycleMatrix } from "../formation-instancing/readFormationCycleMatrix";
import type { ICollisionTopology } from "./ICollisionTopology";

/**
 * Linear mixes of two samples keep each point inside their segment, and those of
 * the joints of a skin inside their hull, so the samples bound every phase.
 */
export function cycleBounds(
  geometry: THREE.BufferGeometry,
  topology: ICollisionTopology,
  cycle: IAutoMovieRenderFormationCycle,
  take: IAutoMovieRenderFormationCycleTake,
): THREE.Box3 | null {
  const visit: ReturnType<typeof readCycleInfluences> = readCycleInfluences(geometry);
  let result: THREE.Box3 | null = null;
  if (visit !== null) {
    const rest: Map<number, THREE.Box3> = new Map();
    const point: THREE.Vector3 = new THREE.Vector3();
    for (const vertex of topology.triangles) {
      point.fromBufferAttribute(topology.positions, vertex);
      visit(vertex, (row): void => {
        let box: THREE.Box3 | undefined = rest.get(row);
        if (box === undefined) rest.set(row, (box = new THREE.Box3()));
        box.expandByPoint(point);
      });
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
