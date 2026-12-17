import * as THREE from "three";

import type { ICollisionTopology } from "./ICollisionTopology";
import type { ICollisionTriangleSurface } from "./ICollisionTriangleSurface";
import type { IHierarchy } from "./IHierarchy";
import type { ITriangleDistanceScratch } from "./ITriangleDistanceScratch";
import { createTriangleDistanceScratch } from "./createTriangleDistanceScratch";
import { readRigidTopologyCache } from "./readRigidTopologyCache";
import { triangleDistance } from "./triangleDistance";

const SCRATCH_INV_A: THREE.Matrix4 = new THREE.Matrix4();
const SCRATCH_REL: THREE.Matrix4 = new THREE.Matrix4();
const SCRATCH_SA0: THREE.Vector3 = new THREE.Vector3();
const SCRATCH_SA1: THREE.Vector3 = new THREE.Vector3();
const SCRATCH_SA2: THREE.Vector3 = new THREE.Vector3();
const SCRATCH_TB0: THREE.Vector3 = new THREE.Vector3();
const SCRATCH_TB1: THREE.Vector3 = new THREE.Vector3();
const SCRATCH_TB2: THREE.Vector3 = new THREE.Vector3();
const SCRATCH_TRI: ITriangleDistanceScratch = createTriangleDistanceScratch();

/**
 * Prove that two rigidly placed closed triangle surfaces are strictly farther
 * than `worldMargin` apart using their cached local-space BVHs, without posing
 * full vertex buffers or refitting world-space hierarchies.
 *
 * Ports FCL `BVHDistanceTraversalNode` / `MeshDistanceTraversalNode`
 * (`ae86ecde7880`,
 * `include/fcl/narrowphase/detail/traversal/distance/mesh_distance_traversal_node-inl.h`,
 * BSD-3-Clause) and `collisionRecurse` (`traversal_recurse-inl.h:84-129`,
 * BSD-3-Clause): projects `B`'s local BVH nodes into `A`'s local frame via
 * `M_rel = worldA^-1 * worldB` using Arvo's affine AABB transform (JoltPhysics
 * `AABox::Transformed`, `7f019b736a52`, MIT), prunes subtrees separated beyond
 * `worldMargin`, and evaluates surviving leaf pairs in world space with FCL's
 * exact `TriangleDistance::triDistance`.
 *
 * @returns The proven minimum world distance (strictly greater than
 *   `worldMargin`, or `Number.MAX_VALUE` when pruned with no tighter lower
 *   bound) if strictly separated, or `null` when any triangle pair is within
 *   `worldMargin` or `worldA` is non-affine / singular.
 */
export function areLocalRigidSurfacesSeparated(
  topologyA: ICollisionTopology,
  worldA: THREE.Matrix4,
  topologyB: ICollisionTopology,
  worldB: THREE.Matrix4,
  worldMargin: number,
): number | null {
  const ea: readonly number[] = worldA.elements;
  const eb: readonly number[] = worldB.elements;
  if (
    ea[3] !== 0 ||
    ea[7] !== 0 ||
    ea[11] !== 0 ||
    ea[15] !== 1 ||
    eb[3] !== 0 ||
    eb[7] !== 0 ||
    eb[11] !== 0 ||
    eb[15] !== 1 ||
    Math.abs(worldA.determinant()) <= 1e-18
  )
    return null;

  const invA: THREE.Matrix4 = SCRATCH_INV_A.copy(worldA).invert();
  const rel: THREE.Matrix4 = SCRATCH_REL.multiplyMatrices(invA, worldB);
  const ie: readonly number[] = invA.elements;
  const re: readonly number[] = rel.elements;

  // Conservative local-frame padding along A's axes for any world vector of
  // length `<= worldMargin`: `|e_r^T * L_A^-1 * w| <= worldMargin * ||row_r(L_A^-1)||_2`.
  const padX: number = worldMargin * Math.hypot(ie[0]!, ie[4]!, ie[8]!);
  const padY: number = worldMargin * Math.hypot(ie[1]!, ie[5]!, ie[9]!);
  const padZ: number = worldMargin * Math.hypot(ie[2]!, ie[6]!, ie[10]!);

  // Check if A's linear part has orthogonal columns so we can also apply the
  // exact Euclidean squared-distance lower bound `(dx*sx)^2 + (dy*sy)^2 + (dz*sz)^2`.
  const sxA: number = Math.hypot(ea[0]!, ea[1]!, ea[2]!);
  const syA: number = Math.hypot(ea[4]!, ea[5]!, ea[6]!);
  const szA: number = Math.hypot(ea[8]!, ea[9]!, ea[10]!);
  const orthA: boolean =
    sxA > 1e-12 &&
    syA > 1e-12 &&
    szA > 1e-12 &&
    Math.abs(ea[0]! * ea[4]! + ea[1]! * ea[5]! + ea[2]! * ea[6]!) <=
      1e-5 * sxA * syA &&
    Math.abs(ea[0]! * ea[8]! + ea[1]! * ea[9]! + ea[2]! * ea[10]!) <=
      1e-5 * sxA * szA &&
    Math.abs(ea[4]! * ea[8]! + ea[5]! * ea[9]! + ea[6]! * ea[10]!) <=
      1e-5 * syA * szA;
  const marginSq: number = worldMargin * worldMargin;
  const scaleB: number = Math.max(
    Math.hypot(eb[0]!, eb[1]!, eb[2]!),
    Math.hypot(eb[4]!, eb[5]!, eb[6]!),
    Math.hypot(eb[8]!, eb[9]!, eb[10]!),
  );
  const scaleA: number = Math.max(sxA, syA, szA);

  const cacheA: ReturnType<typeof readRigidTopologyCache> =
    readRigidTopologyCache(topologyA);
  const cacheB: ReturnType<typeof readRigidTopologyCache> =
    readRigidTopologyCache(topologyB);
  const surfA: ICollisionTriangleSurface = cacheA.surface();
  const surfB: ICollisionTriangleSurface = cacheB.surface();
  const treeA: IHierarchy = cacheA.hierarchy();
  const treeB: IHierarchy = cacheB.hierarchy();
  const trisA: Uint32Array = surfA.triangles;
  const valsA: ICollisionTriangleSurface["values"] = surfA.values;
  const trisB: Uint32Array = surfB.triangles;
  const valsB: ICollisionTriangleSurface["values"] = surfB.values;

  const r00: number = re[0]!;
  const r01: number = re[4]!;
  const r02: number = re[8]!;
  const r03: number = re[12]!;
  const r10: number = re[1]!;
  const r11: number = re[5]!;
  const r12: number = re[9]!;
  const r13: number = re[13]!;
  const r20: number = re[2]!;
  const r21: number = re[6]!;
  const r22: number = re[10]!;
  const r23: number = re[14]!;

  /**
   * Lower bound on world distance between A-local box `a` and B-local box `b`,
   * returning a value strictly greater than `worldMargin` when pruned, or `-1`
   * when the boxes may lie within `worldMargin`.
   */
  function boxSeparationLowerBound(
    a: Pick<IHierarchy, "low" | "high">,
    b: Pick<IHierarchy, "low" | "high">,
  ): number {
    const bx0: number = b.low[0]!;
    const by0: number = b.low[1]!;
    const bz0: number = b.low[2]!;
    const bx1: number = b.high[0]!;
    const by1: number = b.high[1]!;
    const bz1: number = b.high[2]!;

    const x00: number = r00 * bx0;
    const x01: number = r00 * bx1;
    const x10: number = r01 * by0;
    const x11: number = r01 * by1;
    const x20: number = r02 * bz0;
    const x21: number = r02 * bz1;
    const bMinX: number =
      r03 +
      (x00 < x01 ? x00 : x01) +
      (x10 < x11 ? x10 : x11) +
      (x20 < x21 ? x20 : x21);
    const bMaxX: number =
      r03 +
      (x00 > x01 ? x00 : x01) +
      (x10 > x11 ? x10 : x11) +
      (x20 > x21 ? x20 : x21);
    const dx: number = Math.max(0, a.low[0]! - bMaxX, bMinX - a.high[0]!);
    if (dx > padX) return orthA ? dx * sxA : worldMargin + 1e-12;

    const y00: number = r10 * bx0;
    const y01: number = r10 * bx1;
    const y10: number = r11 * by0;
    const y11: number = r11 * by1;
    const y20: number = r12 * bz0;
    const y21: number = r12 * bz1;
    const bMinY: number =
      r13 +
      (y00 < y01 ? y00 : y01) +
      (y10 < y11 ? y10 : y11) +
      (y20 < y21 ? y20 : y21);
    const bMaxY: number =
      r13 +
      (y00 > y01 ? y00 : y01) +
      (y10 > y11 ? y10 : y11) +
      (y20 > y21 ? y20 : y21);
    const dy: number = Math.max(0, a.low[1]! - bMaxY, bMinY - a.high[1]!);
    if (dy > padY) return orthA ? dy * syA : worldMargin + 1e-12;

    const z00: number = r20 * bx0;
    const z01: number = r20 * bx1;
    const z10: number = r21 * by0;
    const z11: number = r21 * by1;
    const z20: number = r22 * bz0;
    const z21: number = r22 * bz1;
    const bMinZ: number =
      r23 +
      (z00 < z01 ? z00 : z01) +
      (z10 < z11 ? z10 : z11) +
      (z20 < z21 ? z20 : z21);
    const bMaxZ: number =
      r23 +
      (z00 > z01 ? z00 : z01) +
      (z10 > z11 ? z10 : z11) +
      (z20 > z21 ? z20 : z21);
    const dz: number = Math.max(0, a.low[2]! - bMaxZ, bMinZ - a.high[2]!);
    if (dz > padZ) return orthA ? dz * szA : worldMargin + 1e-12;

    if (orthA) {
      const wx: number = dx * sxA;
      const wy: number = dy * syA;
      const wz: number = dz * szA;
      const dSq: number = wx * wx + wy * wy + wz * wz;
      if (dSq > marginSq) return Math.sqrt(dSq);
    }
    return -1;
  }

  function worldSize(
    node: Pick<IHierarchy, "low" | "high">,
    scale: number,
  ): number {
    return (
      (node.high[0]! -
        node.low[0]! +
        (node.high[1]! - node.low[1]!) +
        (node.high[2]! - node.low[2]!)) *
      scale
    );
  }

  let bestProvenGap: number = Number.MAX_VALUE;

  function recurse(a: IHierarchy, b: IHierarchy): boolean {
    const lb: number = boxSeparationLowerBound(a, b);
    if (lb > worldMargin) {
      if (lb < bestProvenGap) bestProvenGap = lb;
      return true;
    }
    if (a.type === "leaf" && b.type === "leaf") {
      for (const entryA of a.triangles) {
        let loadedA: boolean = false;
        for (const entryB of b.triangles) {
          const leafLb: number = boxSeparationLowerBound(entryA, entryB);
          if (leafLb > worldMargin) {
            if (leafLb < bestProvenGap) bestProvenGap = leafLb;
            continue;
          }
          if (!loadedA) {
            const ia: number = entryA.ordinal * 3;
            SCRATCH_SA0.copy(valsA[trisA[ia]!]!).applyMatrix4(worldA);
            SCRATCH_SA1.copy(valsA[trisA[ia + 1]!]!).applyMatrix4(worldA);
            SCRATCH_SA2.copy(valsA[trisA[ia + 2]!]!).applyMatrix4(worldA);
            loadedA = true;
          }
          const ib: number = entryB.ordinal * 3;
          SCRATCH_TB0.copy(valsB[trisB[ib]!]!).applyMatrix4(worldB);
          SCRATCH_TB1.copy(valsB[trisB[ib + 1]!]!).applyMatrix4(worldB);
          SCRATCH_TB2.copy(valsB[trisB[ib + 2]!]!).applyMatrix4(worldB);
          const dist: number = triangleDistance(
            SCRATCH_SA0,
            SCRATCH_SA1,
            SCRATCH_SA2,
            SCRATCH_TB0,
            SCRATCH_TB1,
            SCRATCH_TB2,
            SCRATCH_TRI,
            worldMargin,
          );
          if (dist <= worldMargin) return false;
          if (dist < bestProvenGap) bestProvenGap = dist;
        }
      }
      return true;
    }
    if (
      b.type === "leaf" ||
      (a.type === "branch" && worldSize(a, scaleA) > worldSize(b, scaleB))
    ) {
      if (a.type === "branch") return recurse(a.left, b) && recurse(a.right, b);
    }
    if (b.type === "branch") return recurse(a, b.left) && recurse(a, b.right);
    return true;
  }

  return recurse(treeA, treeB) ? bestProvenGap : null;
}
