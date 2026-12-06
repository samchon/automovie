import { AutoMovieEngineRigidTransform } from "@automovie/engine";
import type {
  IAutoMoviePropBox,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IBodyEnvelope } from "./IBodyEnvelope";

/** Intersect the clipped oriented bounds with the solid's exact axis bounds. */
export function projectSection(
  corners: readonly IAutoMovieVector3[],
  transform: IAutoMovieRigidTransform,
  tight: IAutoMoviePropBox,
  plane: number,
): IBodyEnvelope {
  const box: IBodyEnvelope = {
    minX: Infinity,
    maxX: -Infinity,
    minY: Infinity,
    maxY: -Infinity,
    near: Math.max(tight.min.z, plane),
    depth: tight.max.z,
  };
  if (box.depth < plane) return box;
  const points: IAutoMovieVector3[] = corners.map(
    AutoMovieEngineRigidTransform.preparePoint(transform),
  );
  function include(x: number, y: number): void {
    box.minX = Math.min(box.minX, x);
    box.maxX = Math.max(box.maxX, x);
    box.minY = Math.min(box.minY, y);
    box.maxY = Math.max(box.maxY, y);
  }
  for (const [index, point] of points.entries()) {
    if (point.z >= plane) include(point.x, point.y);
    for (const bit of [1, 2, 4]) {
      if ((index & bit) !== 0) continue;
      const other: IAutoMovieVector3 = points[index | bit]!;
      if ((point.z < plane) === (other.z < plane)) continue;
      const share: number = (plane - point.z) / (other.z - point.z);
      include(
        point.x + (other.x - point.x) * share,
        point.y + (other.y - point.y) * share,
      );
    }
  }
  return {
    ...box,
    minX: Math.max(box.minX, tight.min.x),
    maxX: Math.min(box.maxX, tight.max.x),
    minY: Math.max(box.minY, tight.min.y),
    maxY: Math.min(box.maxY, tight.max.y),
  };
}
