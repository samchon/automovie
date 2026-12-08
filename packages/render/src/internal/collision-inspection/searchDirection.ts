import * as THREE from "three";

import type { CollisionWitnessOutcome } from "./CollisionWitnessOutcome";
import type { ICollisionDepth } from "./ICollisionDepth";
import type { IEdgeQueryResult } from "./IEdgeQueryResult";
import type { ISearchDirection } from "./ISearchDirection";
import { readDrawnCollisionEdges } from "./readDrawnCollisionEdges";
import { spendTriangles } from "./spendTriangles";
import { tolerance } from "./tolerance";
import { witness } from "./witness";

/**
 * Test one part's drawn vertices, then its drawn edges, against the other's
 * solid.
 */
export function searchDirection(
  direction: ISearchDirection,
): CollisionWitnessOutcome {
  const { mover, source, posed, solid, allowance, budget } = direction;
  const reach: THREE.Box3 | null =
    solid.bounds === null
      ? null
      : solid.bounds.clone().expandByScalar(solid.error + posed.error);
  function spend(cost: number): boolean {
    if (budget.comparisons === 0 || !spendTriangles(budget, cost)) return false;
    --budget.comparisons;
    return true;
  }
  for (const vertex of posed.drawn) {
    const point: THREE.Vector3 = posed.values[vertex]!;
    if (reach !== null && !reach.containsPoint(point)) continue;
    if (source.owns !== undefined && !source.owns(point)) continue;
    if (!spend(solid.cost)) return { success: false, type: "budget" };
    const depth: ICollisionDepth = solid.distance(point);
    const limit: number =
      -allowance(mover, posed.label?.(vertex), depth.joint) -
      tolerance(posed.error + solid.error, point);
    if (depth.separation < limit) return witness(point, depth.separation);
  }
  const box: THREE.Box3 = new THREE.Box3();
  for (const [a, b] of readDrawnCollisionEdges(posed)) {
    const start: THREE.Vector3 = posed.values[a]!;
    const end: THREE.Vector3 = posed.values[b]!;
    if (reach !== null && !reach.intersectsBox(box.setFromPoints([start, end])))
      continue;
    if (source.owns !== undefined && !source.owns(start) && !source.owns(end))
      continue;
    if (!spend(0)) return { success: false, type: "budget" };
    // Before the deepest point and its joints are known, only the bare
    // tolerance can reject the edge: no window can be tighter than zero.
    const edgeTolerance: number = tolerance(
      posed.error + solid.error,
      start,
      end,
    );
    const deepest: IEdgeQueryResult = solid.deepest(
      start,
      end,
      -edgeTolerance,
      budget,
    );
    if (deepest === "budget") return { success: false, type: "budget" };
    if (deepest === null) continue;
    const near: number =
      deepest.point.distanceToSquared(start) <=
      deepest.point.distanceToSquared(end)
        ? a
        : b;
    const limit: number =
      -allowance(mover, posed.label?.(near), deepest.joint) - edgeTolerance;
    if (
      deepest.separation < limit &&
      (source.owns === undefined || source.owns(deepest.point))
    )
      return witness(deepest.point, deepest.separation);
  }
  return { success: true, type: "clear" };
}
