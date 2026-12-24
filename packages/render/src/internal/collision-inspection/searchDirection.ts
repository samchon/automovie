import type * as THREE from "three";

import type { CollisionWitnessOutcome } from "./CollisionWitnessOutcome";
import type { ICollisionDepth } from "./ICollisionDepth";
import type { IEdgeQueryResult } from "./IEdgeQueryResult";
import type { ISearchDirection } from "./ISearchDirection";
import { affordsCollisionWork } from "./affordsCollisionWork";
import { readDrawnCollisionEdges } from "./readDrawnCollisionEdges";
import { readSurfaceComponents } from "./readSurfaceComponents";
import { spendCollisionWork } from "./spendCollisionWork";
import { tolerance } from "./tolerance";
import { witness } from "./witness";

/**
 * Test one part's drawn vertices, then its drawn edges, against the other's
 * solid.
 */
export function searchDirection(
  direction: ISearchDirection,
): CollisionWitnessOutcome {
  const { mover, source, posed, solid, allowance, budget, observeAllowed } = direction;
  const errorSum: number = posed.error + solid.error;
  // When unlabelled, `allowance(mover, undefined, undefined)` is constant for
  // the pair (negative only where `readAssemblyContacts` looks for parts that
  // stand no farther apart than a gap). Named allowances in `allowanceLaw` are
  // always non-negative.
  const floorAllowance: number =
    posed.label === undefined && !solid.hasLabels
      ? allowance(mover, undefined, undefined)
      : 0;
  const outsideCutoff: boolean = floorAllowance >= 0;
  /** The gap up to which a point outside the solid still counts, metres. */
  const gap: number = Math.max(0, -floorAllowance);
  const reach: number = errorSum + gap;
  const hasReach: boolean = solid.bounds !== null;
  const reachMinX: number = hasReach ? solid.bounds!.min.x - reach : 0;
  const reachMinY: number = hasReach ? solid.bounds!.min.y - reach : 0;
  const reachMinZ: number = hasReach ? solid.bounds!.min.z - reach : 0;
  const reachMaxX: number = hasReach ? solid.bounds!.max.x + reach : 0;
  const reachMaxY: number = hasReach ? solid.bounds!.max.y + reach : 0;
  const reachMaxZ: number = hasReach ? solid.bounds!.max.z + reach : 0;
  function spend(cost: number): boolean {
    return (
      affordsCollisionWork(budget, "comparisons", 1) &&
      spendCollisionWork(budget, "surfaceTriangles", cost) &&
      spendCollisionWork(budget, "comparisons", 1)
    );
  }

  // Dual-BVH separation + Jordan-Brouwer component check: if no triangle of
  // `posed` comes within `pad` of `solid`'s certified closed boundary, every
  // connected component of `posed` lies strictly on one side of `solid`.
  // Testing one representative vertex per component proves exterior clearance
  // in O(log T) instead of O(V * T + E * T).
  if (source.owns === undefined && solid.separateFrom !== undefined) {
    const pad: number = reach;
    const alreadySeparated: boolean =
      direction.separatedMargin !== undefined &&
      direction.separatedMargin >= pad;
    const separated: boolean =
      alreadySeparated || solid.separateFrom(posed, pad);
    if (separated) {
      if (!alreadySeparated) direction.onSeparated?.(pad);
      const components: Uint32Array = readSurfaceComponents(posed);
      let allOutside: boolean = true;
      for (let i: number = 0; i < components.length; ++i) {
        const rep: number = components[i]!;
        const point: THREE.Vector3 = posed.values[rep]!;
        if (!spend(solid.cost)) return { success: false, type: "budget" };
        const depth: ICollisionDepth = solid.distance(point, outsideCutoff);
        if (depth.separation <= 0) {
          const limit: number =
            -allowance(mover, posed.label?.(rep), depth.joint) -
            tolerance(posed.error + solid.error, point);
          if (depth.separation < limit) return witness(point, depth.separation);
          allOutside = false;
          break;
        }
      }
      if (allOutside) return { success: true, type: "clear" };
    }
  }

  const outsideVertex: Uint8Array | undefined = outsideCutoff
    ? new Uint8Array(posed.values.length)
    : undefined;
  const drawn = posed.drawn;
  for (let i: number = 0; i < drawn.length; ++i) {
    const vertex: number = drawn[i]!;
    const point: THREE.Vector3 = posed.values[vertex]!;
    if (
      hasReach &&
      (point.x < reachMinX ||
        point.x > reachMaxX ||
        point.y < reachMinY ||
        point.y > reachMaxY ||
        point.z < reachMinZ ||
        point.z > reachMaxZ)
    ) {
      if (outsideVertex !== undefined) outsideVertex[vertex] = 1;
      continue;
    }
    if (source.owns !== undefined && !source.owns(point)) continue;
    if (!spend(solid.cost)) return { success: false, type: "budget" };
    const depth: ICollisionDepth = solid.distance(point, outsideCutoff);
    if (outsideVertex !== undefined && depth.separation > 0)
      outsideVertex[vertex] = 1;
    const joint: string | undefined = posed.label?.(vertex);
    const allowed: number = allowance(mover, joint, depth.joint);
    const error: number = tolerance(errorSum, point);
    const limit: number = -allowed - error;
    if (depth.separation < limit) return witness(point, depth.separation);
    if (
      observeAllowed !== undefined &&
      allowed > 0 &&
      depth.separation < -error
    )
      observeAllowed(point, depth.separation, mover, joint, depth.joint);
  }
  for (const [a, b] of readDrawnCollisionEdges(posed)) {
    const start: THREE.Vector3 = posed.values[a]!;
    const end: THREE.Vector3 = posed.values[b]!;
    if (
      hasReach &&
      ((start.x < reachMinX && end.x < reachMinX) ||
        (start.x > reachMaxX && end.x > reachMaxX) ||
        (start.y < reachMinY && end.y < reachMinY) ||
        (start.y > reachMaxY && end.y > reachMaxY) ||
        (start.z < reachMinZ && end.z < reachMinZ) ||
        (start.z > reachMaxZ && end.z > reachMaxZ))
    )
      continue;
    if (source.owns !== undefined && !source.owns(start) && !source.owns(end))
      continue;
    if (!spend(0)) return { success: false, type: "budget" };
    // Before the deepest point and its joints are known, only the gap and the
    // bare tolerance can reject the edge: no window can be tighter than zero.
    const edgeTolerance: number = tolerance(errorSum, start, end);
    const deepest: IEdgeQueryResult = solid.deepest(
      start,
      end,
      gap - edgeTolerance,
      budget,
      outsideVertex !== undefined && outsideVertex[a] === 1,
    );
    if (deepest === "budget") return { success: false, type: "budget" };
    if (deepest === null) continue;
    const near: number =
      deepest.point.distanceToSquared(start) <=
      deepest.point.distanceToSquared(end)
        ? a
        : b;
    const joint: string | undefined = posed.label?.(near);
    const allowed: number = allowance(mover, joint, deepest.joint);
    const limit: number = -allowed - edgeTolerance;
    const violates: boolean = deepest.separation < limit;
    const permitted: boolean = observeAllowed !== undefined &&
      allowed > 0 &&
      deepest.separation < -edgeTolerance;
    if (
      (!violates &&
      !permitted) ||
      (source.owns !== undefined &&
      !source.owns(deepest.point))
    )
      continue;
    if (violates) return witness(deepest.point, deepest.separation);
    observeAllowed!(
      deepest.point,
      deepest.separation,
      mover,
      joint,
      deepest.joint,
    );
  }
  return { success: true, type: "clear" };
}
