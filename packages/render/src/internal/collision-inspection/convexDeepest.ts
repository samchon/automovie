import type { IAutoMovieVector3 } from "@automovie/interface";
import * as THREE from "three";

import type { IDeepestPoint } from "./IDeepestPoint";

/**
 * The deepest point of a segment inside a convex solid. The Engine reads the
 * segment's least signed distance first; along a segment the signed distance to
 * a convex solid is convex, so a golden section search, which reads one new
 * depth for each cut, locates the point to `resolution` along the segment: the
 * depth there differs from the deepest by at most that much, since a signed
 * distance changes no faster than the point moves.
 *
 * @reference J. Kiefer, "Sequential minimax search for a maximum", Proceedings of
 *   the American Mathematical Society 4, 1953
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
  let left: number = 1 - GOLDEN;
  let right: number = GOLDEN;
  let [near, far]: [number, number] = [value(left), value(right)];
  while ((high - low) * span > resolution) {
    const shallow: boolean = near <= far;
    if (shallow) [high, right, far] = [right, left, near];
    else [low, left, near] = [left, right, far];
    // Nothing compares the depths of the last piece.
    if ((high - low) * span <= resolution) break;
    if (shallow) {
      left = high - GOLDEN * (high - low);
      near = value(left);
    } else {
      right = low + GOLDEN * (high - low);
      far = value(right);
    }
  }
  const point: THREE.Vector3 = at((low + high) / 2);
  return { point, separation: distance(point, point) };
}

/** The share that a cut keeps, so that one of its two readings serves the next cut: (√5 - 1) / 2. */
const GOLDEN: number = (Math.sqrt(5) - 1) / 2;
