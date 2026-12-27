import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { ICollisionMotionPose } from "./ICollisionMotionPose";

/** Unmatched snapshot features have infinite displacement. */
export function measureCollisionDisplacement(
  a: ICollisionMotionPose,
  b: ICollisionMotionPose,
): number {
  if (a.points.length !== b.points.length) return Infinity;
  let largest: number = 0;
  for (let i: number = 0; i < a.points.length; ++i) {
    const p = a.points[i]!;
    const q = b.points[i]!;
    largest =
      Math.max(largest, AutoMovieGeometryMath.hypot(p.x - q.x, p.y - q.y, p.z - q.z));
  }
  return largest;
}
