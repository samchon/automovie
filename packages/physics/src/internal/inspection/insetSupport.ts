import {
  AutoMovieGeometryMath as G,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type { IAutoMovieVector3 as Vector } from "@automovie/interface";

// IHMC 4d2cfcc ConvexPolygonScaler.java:75-195. Intersect inward-offset
// edge half-planes of the counterclockwise XZ hull. An empty inset is unusable.
export function insetSupport(hull: Vector[], inset: number): Vector[] {
  if (!inset || hull.length < 2) return hull;
  if (hull.length === 2) {
    const length: number = V.horizontalDistance(hull[0]!, hull[1]!);
    if (length < 2 * inset) return [];
    const lerp: (t: number) => Vector = V.prepareLerp(hull[0]!, hull[1]!);
    return G.prepareConvexHull2D()([
      lerp(inset / length),
      lerp(1 - inset / length),
    ]);
  }
  let result: Vector[] = hull;
  for (let i: number = 0; i < hull.length && result.length; ++i) {
    const a: Vector = hull[i]!;
    const b: Vector = hull[(i + 1) % hull.length]!;
    const edge: Vector = V.subtract(b, a);
    const shift: number = inset * Math.hypot(edge.x, edge.z);
    const distance = (p: Vector): number => edge.x * (p.z -
      a.z) -
      edge.z * (p.x -
      a.x) -
      shift;
    let previous: Vector = result[result.length - 1]!;
    let before: number = distance(previous);
    const clipped: Vector[] = [];
    for (const point of result) {
      const after: number = distance(point);
      if ((before < 0 && after > 0) || (before > 0 && after < 0))
        clipped.push(V.prepareLerp(previous, point)(before / (before - after)));
      if (after >= 0) clipped.push(point);
      previous = point;
      before = after;
    }
    result = clipped;
  }
  return G.prepareConvexHull2D()(result);
}
