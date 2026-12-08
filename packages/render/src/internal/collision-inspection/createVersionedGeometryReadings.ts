import type * as THREE from "three";

import type { IRigidGeometry } from "../displayed-geometry/IRigidGeometry";
import { readRigidDisplayedGeometry } from "../displayed-geometry/readRigidDisplayedGeometry";
import type { ICachedRigidMesh } from "./ICachedRigidMesh";
import type { ICollisionGeometryReadings } from "./ICollisionGeometryReadings";
import type { ITopologyInput } from "./ITopologyInput";
import type { IVersionedRigidGeometry } from "./IVersionedRigidGeometry";
import { readTopologyInput } from "./readTopologyInput";
import { sameTopologyInput } from "./sameTopologyInput";

/**
 * Create a cross-frame rigid geometry reading cache whose entries invalidate
 * automatically whenever a geometry's position/index buffers, versions, draw
 * range or morph targets change.
 *
 * Follows the persistent local geometry cache architecture of FCL `BVHModel`
 * (`ae86ecd`, `include/fcl/geometry/bvh/BVH_model.h`, BSD-3-Clause) and
 * Bullet3 `btBvhTriangleMeshShape` (`d3afe761`, zlib): rigid local topology
 * and box proofs are derived once per resident geometry version instead of
 * rebuilt on every frame or motion subdivision.
 */
export function createVersionedGeometryReadings(): ICollisionGeometryReadings {
  const entries: WeakMap<THREE.BufferGeometry, IVersionedRigidGeometry> =
    new WeakMap();
  function readRigid(geometry: THREE.BufferGeometry): IRigidGeometry {
    const input: ITopologyInput | null = readTopologyInput(geometry);
    const hasMorphTargets: boolean = Boolean(
      geometry.morphAttributes.position?.length,
    );
    const previous: IVersionedRigidGeometry | undefined = entries.get(geometry);
    if (
      previous !== undefined &&
      previous.hasMorphTargets === hasMorphTargets &&
      ((previous.input === null && input === null) ||
        (input !== null && sameTopologyInput(previous.input ?? undefined, input)))
    )
      return previous.rigid;
    const rigid: IRigidGeometry = readRigidDisplayedGeometry(geometry);
    entries.set(geometry, { input, hasMorphTargets, rigid });
    return rigid;
  }
  const rigidMeshes: WeakMap<THREE.Mesh, ICachedRigidMesh> = new WeakMap();
  return {
    boxes: new Map(),
    rigid: new Map(),
    readRigid,
    readBox: (geometry: THREE.BufferGeometry): THREE.Box3 | null =>
      readRigid(geometry).localBox,
    rigidMeshes,
  };
}
