import { AutoMovieGeometryTriangleGeometryOperations } from "@automovie/geometry";
import type { IAutoMovieVector3 as Vector } from "@automovie/interface";

import type { IndexedClothStencil } from "./IndexedClothStencil";

const closestPointOnTriangle = AutoMovieGeometryTriangleGeometryOperations.closestPointOnTriangle;

/** Point-face contact weights from the face's nearest point, edges included. */
export function indexedClothFaceWeights(
  p: Vector,
  a: Vector,
  b: Vector,
  c: Vector,
  scratch?: Float64Array,
): IndexedClothStencil {
  const weights: Float64Array = scratch ?? new Float64Array(3);
  closestPointOnTriangle(
    p.x,
    p.y,
    p.z,
    a.x,
    a.y,
    a.z,
    b.x,
    b.y,
    b.z,
    c.x,
    c.y,
    c.z,
    weights,
  );
  return [1, 0 - weights[0]!, 0 - weights[1]!, 0 - weights[2]!];
}
