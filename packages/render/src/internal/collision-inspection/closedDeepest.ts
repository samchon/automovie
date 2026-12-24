import type { IAutoMovieSpatialQueryEntry } from "@automovie/interface";
import * as THREE from "three";

import type { ICollisionDepth } from "./ICollisionDepth";
import type { ICollisionWitnessBudget } from "./ICollisionWitnessBudget";
import type { IDeepestPoint } from "./IDeepestPoint";
import type { IEdgeQueryResult } from "./IEdgeQueryResult";
import type { IPosedSurface } from "./IPosedSurface";
import { closedDistance } from "./closedDistance";
import { readCrossingCollisionTriangles } from "./readCrossingCollisionTriangles";
import { spendCollisionWork } from "./spendCollisionWork";

/**
 * The deepest point of a segment inside a closed drawn surface. The segment
 * changes side only where it crosses a triangle, so the middle of each span
 * between consecutive crossings is tested for containment and depth.
 */
export function closedDeepest(
  surface: IPosedSurface,
  a: THREE.Vector3,
  b: THREE.Vector3,
  padding: number,
  budget: ICollisionWitnessBudget,
  outsideHint: boolean = false,
): IEdgeQueryResult {
  const ray: THREE.Ray = new THREE.Ray(a, new THREE.Vector3().subVectors(b, a));
  const length: number = ray.direction.length();
  if (length <= 0) return null;
  const { triangles, values } = surface;
  const triangleCount: number = triangles.length / 3;
  // Keep the crossing reservation independent of the boxes screened out.
  if (!spendCollisionWork(budget, "surfaceTriangles", triangleCount))
    return "budget";
  ray.direction.divideScalar(length);
  const candidates: readonly IAutoMovieSpatialQueryEntry[] =
    readCrossingCollisionTriangles(surface, a, b, padding);
  if (candidates.length === 0 && outsideHint) {
    // Preserve the single-span winding budget reservation; no triangle lies
    // within `padding` of the segment box and endpoint `a` is already strictly
    // outside, so the entire segment lies strictly outside the closed solid.
    if (!spendCollisionWork(budget, "surfaceTriangles", triangleCount))
      return "budget";
    return null;
  }
  const crossings: number[] = [0, 1];
  const hit: THREE.Vector3 = new THREE.Vector3();
  for (const { ordinal } of candidates) {
    const i: number = ordinal * 3;
    if (
      ray.intersectTriangle(
        values[triangles[i]!]!,
        values[triangles[i + 1]!]!,
        values[triangles[i + 2]!]!,
        false,
        hit,
      ) !== null
    ) {
      const t: number = hit.distanceTo(a) / length;
      if (t > 0 && t < 1) crossings.push(t);
    }
  }
  // One winding pass per proposed span bounds the work even when coincident
  // crossings leave some spans empty.
  if (
    !spendCollisionWork(budget, "surfaceTriangles", triangleCount * (crossings.length - 1))
  )
    return "budget";
  crossings.sort((x: number, y: number): number => x - y);
  let best: IDeepestPoint | null = null;
  for (let i: number = 0; i + 1 < crossings.length; ++i) {
    if (crossings[i + 1]! - crossings[i]! <= 0) continue;
    const point: THREE.Vector3 = new THREE.Vector3().lerpVectors(
      a,
      b,
      (crossings[i]! + crossings[i + 1]!) / 2,
    );
    const depth: ICollisionDepth = closedDistance(surface, point, outsideHint);
    if (best === null || depth.separation < best.separation)
      best = { ...depth, point };
  }
  return best;
}
