import type { IAutoMovieVector3 } from "@automovie/interface";
import * as THREE from "three";

import type { IDeepestPoint } from "./IDeepestPoint";

/**
 * The deepest point of a segment inside a convex solid. The Engine reads the
 * segment's least signed distance first; along a segment the signed distance to
 * a convex solid is convex, so a bracketing search locates the point to
 * `resolution` along the segment: the depth there differs from the deepest by
 * at most that much, since a signed distance changes no faster than the point
 * moves.
 *
 * @param resolution The rounding of the segment's coordinates, metres and above
 *   zero, below which two depths cannot be told apart.
 */
export function convexDeepest(
  distance: (a: IAutoMovieVector3, b: IAutoMovieVector3) => number,
  a: THREE.Vector3,
  b: THREE.Vector3,
  limit: number,
  resolution: number,
): IDeepestPoint | null {
  if (distance(a, b) >= limit) return null;
  function at(t: number): THREE.Vector3 {
    return new THREE.Vector3().lerpVectors(a, b, t);
  }
  function value(t: number): number {
    const point: THREE.Vector3 = at(t);
    return distance(point, point);
  }
  const span: number = a.distanceTo(b);
  let low: number = 0;
  let high: number = 1;
  while ((high - low) * span > resolution) {
    const left: number = low + (high - low) / 3;
    const right: number = high - (high - low) / 3;
    if (value(left) <= value(right)) high = right;
    else low = left;
  }
  const point: THREE.Vector3 = at((low + high) / 2);
  return { point, separation: distance(point, point) };
}
