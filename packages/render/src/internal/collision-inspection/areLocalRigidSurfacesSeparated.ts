import { AutoMovieGeometryMath } from "@automovie/geometry";
import * as THREE from "three";

import { isSingularTransform } from "../displayed-geometry/isSingularTransform";
import { DRAWN_ROUNDOFF } from "./DRAWN_ROUNDOFF";
import type { ICollisionTopology } from "./ICollisionTopology";
import type { ICollisionTriangleSurface } from "./ICollisionTriangleSurface";
import type { IHierarchy } from "./IHierarchy";
import type { ITriangleDistanceScratch } from "./ITriangleDistanceScratch";
import { boxSize } from "./boxSize";
import { createTriangleDistanceScratch } from "./createTriangleDistanceScratch";
import { isAffineMatrix } from "./isAffineMatrix";
import { readRigidTopologyCache } from "./readRigidTopologyCache";
import { triangleDistance } from "./triangleDistance";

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
 * `targetMargin` (or beyond the best exact leaf distance found so far), and
 * evaluates surviving leaf pairs in world space with FCL's exact
 * `TriangleDistance::triDistance`.
 *
 * When `targetMargin > worldMargin`:
 * - returns `null` if any triangle pair lies within `worldMargin`,
 * - returns the exact minimum Euclidean distance when `worldMargin < d <= targetMargin`,
 * - returns a proven lower bound strictly greater than `targetMargin` when `d > targetMargin`.
 *
 * @reference [FCL](https://github.com/flexible-collision-library/fcl): the traversal of
 * two rigid hierarchies
 * @returns The proven minimum world distance (strictly greater than
 *   `worldMargin`, or `Number.MAX_VALUE` when a surface has no triangle) if
 *   strictly separated, or `null` when any triangle pair is within
 *   `worldMargin` or `worldA` is non-affine / singular.
 */
export function areLocalRigidSurfacesSeparated(
  topologyA: ICollisionTopology,
  worldA: THREE.Matrix4,
  topologyB: ICollisionTopology,
  worldB: THREE.Matrix4,
  worldMargin: number,
  targetMargin: number = worldMargin,
): number | null {
  const ea: readonly number[] = worldA.elements;
  const eb: readonly number[] = worldB.elements;
  if (
    !isAffineMatrix(worldA) ||
    !isAffineMatrix(worldB) ||
    isSingularTransform(worldA)
  )
    return null;

  const invA: THREE.Matrix4 = new THREE.Matrix4().copy(worldA).invert();
  const rel: THREE.Matrix4 = new THREE.Matrix4().multiplyMatrices(invA, worldB);
  const scratchSa0: THREE.Vector3 = new THREE.Vector3();
  const scratchSa1: THREE.Vector3 = new THREE.Vector3();
  const scratchSa2: THREE.Vector3 = new THREE.Vector3();
  const scratchTb0: THREE.Vector3 = new THREE.Vector3();
  const scratchTb1: THREE.Vector3 = new THREE.Vector3();
  const scratchTb2: THREE.Vector3 = new THREE.Vector3();
  const scratchTri: ITriangleDistanceScratch = createTriangleDistanceScratch();
  const ie: readonly number[] = invA.elements;
  const re: readonly number[] = rel.elements;

  // Conservative local-frame padding along A's axes for any world vector of
  // length `<= worldMargin`: `|e_r^T * L_A^-1 * w| <= worldMargin * ||row_r(L_A^-1)||_2`.
  // The other way round, a local gap `g` on an axis lies between parallel world
  // planes `g / ||row_r(L_A^-1)||_2` apart, which bounds the distance below.
  const rowX: number = AutoMovieGeometryMath.hypot(ie[0]!, ie[4]!, ie[8]!);
  const rowY: number = AutoMovieGeometryMath.hypot(ie[1]!, ie[5]!, ie[9]!);
  const rowZ: number = AutoMovieGeometryMath.hypot(ie[2]!, ie[6]!, ie[10]!);
  const pruneLimit: number =
    targetMargin > worldMargin ? targetMargin : worldMargin;

  // With orthogonal columns the squared gaps of the three axes add up to the
  // Euclidean lower bound `(dx*sx)^2 + (dy*sy)^2 + (dz*sz)^2`. A cosine within
  // the roundoff of the drawn 32-bit coordinates changes no drawn vertex.
  const sxA: number = AutoMovieGeometryMath.hypot(ea[0]!, ea[1]!, ea[2]!);
  const syA: number = AutoMovieGeometryMath.hypot(ea[4]!, ea[5]!, ea[6]!);
  const szA: number = AutoMovieGeometryMath.hypot(ea[8]!, ea[9]!, ea[10]!);
  const orthA: boolean =
    Math.abs(ea[0]! * ea[4]! + ea[1]! * ea[5]! + ea[2]! * ea[6]!) <=
      DRAWN_ROUNDOFF * sxA * syA &&
    Math.abs(ea[0]! * ea[8]! + ea[1]! * ea[9]! + ea[2]! * ea[10]!) <=
      DRAWN_ROUNDOFF * sxA * szA &&
    Math.abs(ea[4]! * ea[8]! + ea[5]! * ea[9]! + ea[6]! * ea[10]!) <=
      DRAWN_ROUNDOFF * syA * szA;
  const scaleB: number = Math.max(
    AutoMovieGeometryMath.hypot(eb[0]!, eb[1]!, eb[2]!),
    AutoMovieGeometryMath.hypot(eb[4]!, eb[5]!, eb[6]!),
    AutoMovieGeometryMath.hypot(eb[8]!, eb[9]!, eb[10]!),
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

  const ea0: number = ea[0]!;
  const ea1: number = ea[1]!;
  const ea2: number = ea[2]!;
  const ea4: number = ea[4]!;
  const ea5: number = ea[5]!;
  const ea6: number = ea[6]!;
  const ea8: number = ea[8]!;
  const ea9: number = ea[9]!;
  const ea10: number = ea[10]!;
  const ea12: number = ea[12]!;
  const ea13: number = ea[13]!;
  const ea14: number = ea[14]!;
  const eb0: number = eb[0]!;
  const eb1: number = eb[1]!;
  const eb2: number = eb[2]!;
  const eb4: number = eb[4]!;
  const eb5: number = eb[5]!;
  const eb6: number = eb[6]!;
  const eb8: number = eb[8]!;
  const eb9: number = eb[9]!;
  const eb10: number = eb[10]!;
  const eb12: number = eb[12]!;
  const eb13: number = eb[13]!;
  const eb14: number = eb[14]!;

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
   * Tight lower bound on world distance between A-local box `a` and B-local
   * box `b` (0 when boxes overlap). Uses the full 3-axis Euclidean lower bound
   * for orthogonal `worldA` and the max-axis slab lower bound otherwise.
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
    const dxL: number = a.low[0]! - bMaxX;
    const dxR: number = bMinX - a.high[0]!;
    const dx: number = dxL > 0 ? dxL : dxR > 0 ? dxR : 0;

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
    const dyL: number = a.low[1]! - bMaxY;
    const dyR: number = bMinY - a.high[1]!;
    const dy: number = dyL > 0 ? dyL : dyR > 0 ? dyR : 0;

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
    const dzL: number = a.low[2]! - bMaxZ;
    const dzR: number = bMinZ - a.high[2]!;
    const dz: number = dzL > 0 ? dzL : dzR > 0 ? dzR : 0;

    if (dx === 0 && dy === 0 && dz === 0) return 0;
    if (orthA) {
      const wx: number = dx * sxA;
      const wy: number = dy * syA;
      const wz: number = dz * szA;
      return Math.sqrt(wx * wx + wy * wy + wz * wz);
    }
    const gx: number = dx > 0 ? dx / rowX : 0;
    const gy: number = dy > 0 ? dy / rowY : 0;
    const gz: number = dz > 0 ? dz / rowZ : 0;
    return gx > gy ? (gx > gz ? gx : gz) : gy > gz ? gy : gz;
  }

  let bestProvenGap: number = Number.MAX_VALUE;

  function recurse(a: IHierarchy, b: IHierarchy, lb: number): boolean {
    if (lb > pruneLimit || lb >= bestProvenGap) {
      if (lb < bestProvenGap) bestProvenGap = lb;
      return true;
    }
    if (a.type === "leaf" && b.type === "leaf") {
      const aTris = a.triangles;
      const bTris = b.triangles;
      for (let ai: number = 0; ai < aTris.length; ++ai) {
        const entryA = aTris[ai]!;
        let loadedA: boolean = false;
        for (let bi: number = 0; bi < bTris.length; ++bi) {
          const entryB = bTris[bi]!;
          const leafLb: number = boxSeparationLowerBound(entryA, entryB);
          if (leafLb > pruneLimit || leafLb >= bestProvenGap) {
            if (leafLb < bestProvenGap) bestProvenGap = leafLb;
            continue;
          }
          if (!loadedA) {
            const ia: number = entryA.ordinal * 3;
            const va0: THREE.Vector3 = valsA[trisA[ia]!]!;
            const va1: THREE.Vector3 = valsA[trisA[ia + 1]!]!;
            const va2: THREE.Vector3 = valsA[trisA[ia + 2]!]!;
            scratchSa0.set(
              ea0 * va0.x + ea4 * va0.y + ea8 * va0.z + ea12,
              ea1 * va0.x + ea5 * va0.y + ea9 * va0.z + ea13,
              ea2 * va0.x + ea6 * va0.y + ea10 * va0.z + ea14,
            );
            scratchSa1.set(
              ea0 * va1.x + ea4 * va1.y + ea8 * va1.z + ea12,
              ea1 * va1.x + ea5 * va1.y + ea9 * va1.z + ea13,
              ea2 * va1.x + ea6 * va1.y + ea10 * va1.z + ea14,
            );
            scratchSa2.set(
              ea0 * va2.x + ea4 * va2.y + ea8 * va2.z + ea12,
              ea1 * va2.x + ea5 * va2.y + ea9 * va2.z + ea13,
              ea2 * va2.x + ea6 * va2.y + ea10 * va2.z + ea14,
            );
            loadedA = true;
          }
          const ib: number = entryB.ordinal * 3;
          const vb0: THREE.Vector3 = valsB[trisB[ib]!]!;
          const vb1: THREE.Vector3 = valsB[trisB[ib + 1]!]!;
          const vb2: THREE.Vector3 = valsB[trisB[ib + 2]!]!;
          scratchTb0.set(
            eb0 * vb0.x + eb4 * vb0.y + eb8 * vb0.z + eb12,
            eb1 * vb0.x + eb5 * vb0.y + eb9 * vb0.z + eb13,
            eb2 * vb0.x + eb6 * vb0.y + eb10 * vb0.z + eb14,
          );
          scratchTb1.set(
            eb0 * vb1.x + eb4 * vb1.y + eb8 * vb1.z + eb12,
            eb1 * vb1.x + eb5 * vb1.y + eb9 * vb1.z + eb13,
            eb2 * vb1.x + eb6 * vb1.y + eb10 * vb1.z + eb14,
          );
          scratchTb2.set(
            eb0 * vb2.x + eb4 * vb2.y + eb8 * vb2.z + eb12,
            eb1 * vb2.x + eb5 * vb2.y + eb9 * vb2.z + eb13,
            eb2 * vb2.x + eb6 * vb2.y + eb10 * vb2.z + eb14,
          );
          // Cull triangle separating-plane checks only against `bestProvenGap` so
          // a leaf pair separated by `d > worldMargin` never returns `Infinity`
          // and leaves `bestProvenGap` overstated (`Number.MAX_VALUE` or `> d`).
          const triCull: number =
            bestProvenGap < Number.MAX_VALUE ? bestProvenGap : -1;
          const dist: number = triangleDistance(
            scratchSa0,
            scratchSa1,
            scratchSa2,
            scratchTb0,
            scratchTb1,
            scratchTb2,
            scratchTri,
            triCull,
          );
          if (dist <= worldMargin) return false;
          if (dist < bestProvenGap) bestProvenGap = dist;
        }
      }
      return true;
    }
    if (
      b.type === "leaf" ||
      (a.type === "branch" && boxSize(a) * scaleA > boxSize(b) * scaleB)
    ) {
      if (a.type === "branch") {
        const lbL: number = boxSeparationLowerBound(a.left, b);
        const lbR: number = boxSeparationLowerBound(a.right, b);
        if (lbL <= lbR)
          return recurse(a.left, b, lbL) && recurse(a.right, b, lbR);
        return recurse(a.right, b, lbR) && recurse(a.left, b, lbL);
      }
    }
    if (b.type === "branch") {
      const lbL: number = boxSeparationLowerBound(a, b.left);
      const lbR: number = boxSeparationLowerBound(a, b.right);
      if (lbL <= lbR)
        return recurse(a, b.left, lbL) && recurse(a, b.right, lbR);
      return recurse(a, b.right, lbR) && recurse(a, b.left, lbL);
    }
    return true;
  }

  return recurse(treeA, treeB, boxSeparationLowerBound(treeA, treeB))
    ? bestProvenGap
    : null;
}
