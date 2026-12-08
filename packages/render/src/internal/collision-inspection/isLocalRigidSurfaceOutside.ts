import * as THREE from "three";

import type { ICollisionTopology } from "./ICollisionTopology";
import type { ICollisionTriangleSurface } from "./ICollisionTriangleSurface";
import type { IHierarchy } from "./IHierarchy";
import { countCrossings } from "./countCrossings";
import { readRigidTopologyCache } from "./readRigidTopologyCache";
import { safeCoordinates } from "./safeCoordinates";

const SCRATCH_INV: THREE.Matrix4 = new THREE.Matrix4();
const SCRATCH_REL: THREE.Matrix4 = new THREE.Matrix4();
const SCRATCH_PT: THREE.Vector3 = new THREE.Vector3();

/**
 * Certify that every connected component of rigid surface `mover` lies strictly
 * outside closed rigid surface `holder`, given their surfaces are already
 * proven strictly separated.
 *
 * Transforms each component representative vertex of `mover` into `holder`'s
 * local space (`worldHolder^-1 * worldMover`), rejecting points outside
 * `holder`'s local AABB in O(1) and otherwise verifying zero integer ray
 * crossings against `holder`'s cached local triangle hierarchy when `holder` is
 * a certified directed cycle.
 *
 * @returns `true` when every component representative is proven strictly
 *   outside `holder`, or `false` when containment cannot be ruled out locally
 *   (requiring the exact witness search).
 */
export function isLocalRigidSurfaceOutside(
  moverTopology: ICollisionTopology,
  moverWorld: THREE.Matrix4,
  holderTopology: ICollisionTopology,
  holderWorld: THREE.Matrix4,
): boolean {
  const eh: readonly number[] = holderWorld.elements;
  const em: readonly number[] = moverWorld.elements;
  if (
    eh[3] !== 0 ||
    eh[7] !== 0 ||
    eh[11] !== 0 ||
    eh[15] !== 1 ||
    em[3] !== 0 ||
    em[7] !== 0 ||
    em[11] !== 0 ||
    em[15] !== 1 ||
    Math.abs(holderWorld.determinant()) <= 1e-18
  )
    return false;

  const invHolder: THREE.Matrix4 = SCRATCH_INV.copy(holderWorld).invert();
  const rel: THREE.Matrix4 = SCRATCH_REL.multiplyMatrices(
    invHolder,
    moverWorld,
  );
  const moverCache: ReturnType<typeof readRigidTopologyCache> =
    readRigidTopologyCache(moverTopology);
  const holderCache: ReturnType<typeof readRigidTopologyCache> =
    readRigidTopologyCache(holderTopology);
  const components: Uint32Array = moverCache.components();
  const moverSurface: ICollisionTriangleSurface = moverCache.surface();
  const holderBounds: THREE.Box3 = holderTopology.bounds;
  let holderSurface: ICollisionTriangleSurface | undefined;
  let holderTree: IHierarchy | undefined;

  for (let i: number = 0; i < components.length; ++i) {
    const rep: number = components[i]!;
    const pt: THREE.Vector3 = SCRATCH_PT.copy(
      moverSurface.values[rep]!,
    ).applyMatrix4(rel);
    if (
      pt.x < holderBounds.min.x ||
      pt.x > holderBounds.max.x ||
      pt.y < holderBounds.min.y ||
      pt.y > holderBounds.max.y ||
      pt.z < holderBounds.min.z ||
      pt.z > holderBounds.max.z
    )
      continue;
    if (
      !safeCoordinates(holderBounds.min) ||
      !safeCoordinates(holderBounds.max) ||
      !safeCoordinates(pt) ||
      !holderCache.directedCycle()
    )
      return false;
    holderSurface ??= holderCache.surface();
    holderTree ??= holderCache.hierarchy();
    const degree: number | undefined = countCrossings(
      holderSurface,
      holderTree,
      pt,
    );
    if (degree !== 0) return false;
  }
  return true;
}
