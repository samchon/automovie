import * as THREE from "three";

import type { AutoMovieRenderInspectionGeometry } from "../../scene/AutoMovieRenderInspectionGeometry";
import type { ICollisionDepth } from "./ICollisionDepth";
import type { ICollisionWitnessBudget } from "./ICollisionWitnessBudget";
import type { IDeepestPoint } from "./IDeepestPoint";
import type { IEdgeQueryResult } from "./IEdgeQueryResult";
import { closedDistance } from "./closedDistance";
import { readCrossingCollisionTriangles } from "./readCrossingCollisionTriangles";
import { spendTriangles } from "./spendTriangles";

/**
 * The deepest point of a segment inside a closed drawn surface. The segment
 * changes side only where it crosses a triangle, so the middle of each span
 * between consecutive crossings is tested for containment and depth.
 */
export function closedDeepest(
  surface: AutoMovieRenderInspectionGeometry.ISurface,
  a: THREE.Vector3,
  b: THREE.Vector3,
  padding: number,
  budget: ICollisionWitnessBudget,
): IEdgeQueryResult {
  const ray: THREE.Ray = new THREE.Ray(a, new THREE.Vector3().subVectors(b, a));
  const length: number = ray.direction.length();
  if (length <= 0) return null;
  const { triangles, values } = surface;
  const triangleCount: number = triangles.length / 3;
  // Keep the crossing reservation independent of the boxes screened out.
  if (!spendTriangles(budget, triangleCount)) return "budget";
  ray.direction.divideScalar(length);
  const crossings: number[] = [0, 1];
  const hit: THREE.Vector3 = new THREE.Vector3();
  for (const { ordinal } of readCrossingCollisionTriangles(
    surface,
    a,
    b,
    padding,
  )) {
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
  if (!spendTriangles(budget, triangleCount * (crossings.length - 1)))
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
    const depth: ICollisionDepth = closedDistance(surface, point);
    if (best === null || depth.separation < best.separation)
      best = { ...depth, point };
  }
  return best;
}
