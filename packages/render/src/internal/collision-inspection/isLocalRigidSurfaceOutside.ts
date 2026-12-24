import * as THREE from "three";

import { isSingularTransform } from "../displayed-geometry/isSingularTransform";
import type { ICollisionTopology } from "./ICollisionTopology";
import type { ICollisionTriangleSurface } from "./ICollisionTriangleSurface";
import type { IHierarchy } from "./IHierarchy";
import { countCrossings } from "./countCrossings";
import { readRigidTopologyCache } from "./readRigidTopologyCache";
import { safeCoordinates } from "./safeCoordinates";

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
    isSingularTransform(holderWorld)
  )
    return false;

  const invHolder: THREE.Matrix4 = new THREE.Matrix4()
    .copy(holderWorld)
    .invert();
  const rel: THREE.Matrix4 = new THREE.Matrix4().multiplyMatrices(
    invHolder,
    moverWorld,
  );
  const scratchPt: THREE.Vector3 = new THREE.Vector3();
  const moverCache: ReturnType<typeof readRigidTopologyCache> =
    readRigidTopologyCache(moverTopology);
  const holderCache: ReturnType<typeof readRigidTopologyCache> =
    readRigidTopologyCache(holderTopology);
  // Hair is one surface of thousands of components, so their points lie side by side.
  const points: Float64Array = moverCache.representatives();
  const er: readonly number[] = rel.elements;
  const holderBounds: THREE.Box3 = holderTopology.bounds;
  let holderSurface: ICollisionTriangleSurface | undefined;
  let holderTree: IHierarchy | undefined;

  for (let i: number = 0; i < points.length; i += 3) {
    const px: number = points[i]!;
    const py: number = points[i + 1]!;
    const pz: number = points[i + 2]!;
    // Both matrices are affine, so no point needs a division.
    const x: number = er[0]! * px + er[4]! * py + er[8]! * pz + er[12]!;
    if (x < holderBounds.min.x || x > holderBounds.max.x) continue;
    const y: number = er[1]! * px + er[5]! * py + er[9]! * pz + er[13]!;
    if (y < holderBounds.min.y || y > holderBounds.max.y) continue;
    const z: number = er[2]! * px + er[6]! * py + er[10]! * pz + er[14]!;
    if (z < holderBounds.min.z || z > holderBounds.max.z) continue;
    const pt: THREE.Vector3 = scratchPt.set(x, y, z);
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
