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
): IndexedClothStencil {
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
    WEIGHTS,
  );
  return [1, 0 - WEIGHTS[0]!, 0 - WEIGHTS[1]!, 0 - WEIGHTS[2]!];
}

/** The face's own weights, read before the next call overwrites them. */
const WEIGHTS: Float64Array = new Float64Array(3);
