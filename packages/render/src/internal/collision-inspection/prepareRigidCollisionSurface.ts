import type * as THREE from "three";

import type { CollisionSurfaceRead } from "./CollisionSurfaceRead";
import type { ICollisionPartSurface } from "./ICollisionPartSurface";
import type { ICollisionSurfaceBudget } from "./ICollisionSurfaceBudget";
import type { ICollisionTopology } from "./ICollisionTopology";
import type { IPreparedSurfaceRead } from "./IPreparedSurfaceRead";
import { prepareLazyPosedCollisionSurface } from "./prepareLazyPosedCollisionSurface";
import { spendCollisionWork } from "./spendCollisionWork";

/**
 * Prepare a rigid surface: its fixed topology under one world matrix.
 *
 * The surface is posed on first read, within the allowance, and carries its
 * rigid snapshot directly. Its vertex reader is built on that first read, so a
 * surface no pair reads never builds one.
 *
 * @param budget Posed vertices available on first read.
 * @param topology The drawn triangles.
 * @param world The world matrix copied at placement, never mutated after.
 * @param drawn The mesh or batch that draws it. Absent for a surface of no scene.
 * @param slot The instance of the batch, as `ICollisionPartSurface.slot`.
 * @returns The snapshot surface.
 */
export function prepareRigidCollisionSurface(
  budget: ICollisionSurfaceBudget,
  topology: ICollisionTopology,
  world: THREE.Matrix4,
  drawn?: THREE.Object3D,
  slot?: number,
): ICollisionPartSurface {
  let admitted: boolean | undefined;
  const admit = (): boolean =>
    (admitted ??= spendCollisionWork(budget, "posedVertices", topology.positions.count));
  const pose: ICollisionPartSurface["read"] = prepareLazyPosedCollisionSurface(
    budget,
    topology,
    (): IPreparedSurfaceRead => ({
      pose: (vertex: number, target: THREE.Vector3): THREE.Vector3 =>
        target
          .fromBufferAttribute(topology.positions, vertex)
          .applyMatrix4(world),
      error: 0,
    }),
    undefined,
    true,
  );
  return {
    read: (): CollisionSurfaceRead =>
      admit() ? pose() : { success: false, type: "budget" },
    admit,
    snapshot: true,
    rigidSnapshot: { topology, world },
    ...(drawn === undefined ? {} : { drawn }),
    ...(slot === undefined ? {} : { slot }),
  };
}
