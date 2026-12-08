import type * as THREE from "three";

import type { ICollisionTriangleSurface } from "./ICollisionTriangleSurface";
import type { IHierarchy } from "./IHierarchy";
import type { ITriangleDistanceScratch } from "./ITriangleDistanceScratch";
import { createTriangleDistanceScratch } from "./createTriangleDistanceScratch";
import { triangleDistance } from "./triangleDistance";

/**
 * Prove by dual-BVH traversal that every triangle of `first` is strictly
 * farther than `margin` from every triangle of `second`.
 *
 * Ports FCL `collisionRecurse` (`ae86ecd`,
 * `include/fcl/narrowphase/detail/traversal/traversal_recurse-inl.h:84-129`,
 * BSD-3-Clause) and `BVHCollisionTraversalNode::firstOverSecond`
 * (`bvh_collision_traversal_node-inl.h:78-89`, BSD-3-Clause): descends the
 * larger bounding volume first, prunes box pairs separated by more than
 * `margin`, and verifies surviving leaf pairs with FCL's exact
 * `TriangleDistance::triDistance`.
 *
 * @returns `true` when `minDist(first, second) > margin`, `false` when any
 *   triangle pair is within `margin` (including touching or intersecting).
 */
export function areSurfacesSeparated(
  firstSurface: ICollisionTriangleSurface,
  firstTree: IHierarchy,
  secondSurface: ICollisionTriangleSurface,
  secondTree: IHierarchy,
  margin: number,
): boolean {
  function boxesClose(
    a: Pick<IHierarchy, "low" | "high">,
    b: Pick<IHierarchy, "low" | "high">,
  ): boolean {
    const dx: number = Math.max(
      0,
      a.low[0]! - b.high[0]!,
      b.low[0]! - a.high[0]!,
    );
    if (dx > margin) return false;
    const dy: number = Math.max(
      0,
      a.low[1]! - b.high[1]!,
      b.low[1]! - a.high[1]!,
    );
    if (dy > margin) return false;
    const dz: number = Math.max(
      0,
      a.low[2]! - b.high[2]!,
      b.low[2]! - a.high[2]!,
    );
    if (dz > margin) return false;
    return dx * dx + dy * dy + dz * dz <= margin * margin;
  }

  function boxSize(node: Pick<IHierarchy, "low" | "high">): number {
    return (
      node.high[0]! -
      node.low[0]! +
      (node.high[1]! - node.low[1]!) +
      (node.high[2]! - node.low[2]!)
    );
  }

  const firstTris: Uint32Array = firstSurface.triangles;
  const firstVals: ICollisionTriangleSurface["values"] = firstSurface.values;
  const secondTris: Uint32Array = secondSurface.triangles;
  const secondVals: ICollisionTriangleSurface["values"] = secondSurface.values;
  const scratch: ITriangleDistanceScratch = createTriangleDistanceScratch();

  function recurse(a: IHierarchy, b: IHierarchy): boolean {
    if (!boxesClose(a, b)) return true;
    if (a.type === "leaf" && b.type === "leaf") {
      for (const entryA of a.triangles) {
        const ia: number = entryA.ordinal * 3;
        const s0: THREE.Vector3 = firstVals[firstTris[ia]!]!;
        const s1: THREE.Vector3 = firstVals[firstTris[ia + 1]!]!;
        const s2: THREE.Vector3 = firstVals[firstTris[ia + 2]!]!;
        for (const entryB of b.triangles) {
          if (!boxesClose(entryA, entryB)) continue;
          const ib: number = entryB.ordinal * 3;
          const dist: number = triangleDistance(
            s0,
            s1,
            s2,
            secondVals[secondTris[ib]!]!,
            secondVals[secondTris[ib + 1]!]!,
            secondVals[secondTris[ib + 2]!]!,
            scratch,
            margin,
          );
          if (dist <= margin) return false;
        }
      }
      return true;
    }
    if (b.type === "leaf" || (a.type === "branch" && boxSize(a) > boxSize(b))) {
      if (a.type === "branch") return recurse(a.left, b) && recurse(a.right, b);
    }
    if (b.type === "branch") return recurse(a, b.left) && recurse(a, b.right);
    return true;
  }

  return recurse(firstTree, secondTree);
}
