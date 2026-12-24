import type * as THREE from "three";

import { FOUR_PI } from "./FOUR_PI";
import type { ICollisionDepth } from "./ICollisionDepth";
import type { IHierarchy } from "./IHierarchy";
import type { INearestSurfaceTriangle } from "./INearestSurfaceTriangle";
import type { IPosedSurface } from "./IPosedSurface";
import { nearestSurfaceTriangle } from "./nearestSurfaceTriangle";
import { prepareTriangleAngle } from "./prepareTriangleAngle";
import { readCollisionRayWinding } from "./readCollisionRayWinding";
import { readSurfaceHierarchy } from "./readSurfaceHierarchy";

/**
 * Signed distance to a closed drawn surface. An exact directed cycle can
 * substitute its integer ray degree for the generalized winding sum, and a
 * posed triangle hierarchy answers nearest-triangle distance via nearest-first
 * branch-and-bound traversal. When `outsideCutoff` is true, a point whose
 * exact ray degree is zero and whose nearest triangle is strictly beyond
 * `surface.error` returns a positive separation immediately without computing
 * its exact exterior distance.
 */
export function closedDistance(
  surface: IPosedSurface,
  point: THREE.Vector3,
  outsideCutoff: boolean = false,
): ICollisionDepth {
  // The ray winding is read only for a surface whose hierarchy is known.
  const hierarchy: IHierarchy = readSurfaceHierarchy(surface);
  const degree: number | undefined = readCollisionRayWinding(surface, point);
  const cutoff: boolean = degree === 0 && outsideCutoff;
  const { nearest, owner }: INearestSurfaceTriangle = nearestSurfaceTriangle(
    surface,
    hierarchy,
    point,
    cutoff ? surface.error * surface.error : undefined,
  );
  if (cutoff && owner < 0)
    return { separation: surface.error > 0 ? surface.error : Number.MIN_VALUE };
  // Near a surface, and where no triangle was measured, the floating winding
  // decides, including the sign of a zero-distance witness.
  const inside: boolean =
    degree !== undefined && nearest > surface.error && nearest !== Infinity
      ? Math.abs(degree) > 0.5
      : Math.abs(sumSolidAngles(surface, point) / FOUR_PI) > 0.5;
  const joint: string | undefined =
    owner < 0 ? undefined : surface.label?.(owner);
  return {
    separation: inside ? -nearest : nearest,
    ...(joint === undefined ? {} : { joint }),
  };
}

function sumSolidAngles(
  { triangles, values }: IPosedSurface,
  point: THREE.Vector3,
): number {
  const angle: ReturnType<typeof prepareTriangleAngle> = prepareTriangleAngle(
    point,
  );
  let sum: number = 0;
  for (let i: number = 0; i < triangles.length; i += 3)
    sum += angle(
      values[triangles[i]!]!,
      values[triangles[i + 1]!]!,
      values[triangles[i + 2]!]!,
    );
  return sum;
}
