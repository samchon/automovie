import * as THREE from "three";

import type { IAutoMovieRenderFormationClipTake } from "../../scene/formation/IAutoMovieRenderFormationClipTake";
import { readCycleInfluences } from "../formation-instancing/readCycleInfluences";
import { readFormationClipMatrix } from "../formation-instancing/readFormationClipMatrix";
import type { ICollisionTopology } from "./ICollisionTopology";

/**
 * Linear mixes of two samples keep each point inside their segment, and those of
 * the joints of a skin inside their hull, so the samples bound every phase.
 */
export function cycleBounds(
  geometry: THREE.BufferGeometry,
  topology: ICollisionTopology,
  take: IAutoMovieRenderFormationClipTake,
): THREE.Box3 | null {
  const visit: ReturnType<typeof readCycleInfluences> = readCycleInfluences(
    geometry,
  );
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
      for (let sample: number = 0; sample < take.samples; ++sample)
        result.union(
          box.clone().applyMatrix4(
            readFormationClipMatrix({
              matrices: take.matrices,
              part,
              samples: take.samples,
              sample,
            }),
          ),
        );
  }
  return result;
}
