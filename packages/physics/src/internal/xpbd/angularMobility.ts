import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type { IAutoMovieVector3 as Vector } from "@automovie/interface";

import type { IBody } from "./IBody";
import { principalProduct } from "./principalProduct";

// Newton f895949f xpbd/kernels.py:1719-1734,1805-1814.
export function angularMobility(body: IBody, torque: Vector): number {
  if (!body.inverseMass) return 0;
  const local: Vector = Q.rotateVector(Q.inverse(body.orientation), torque);
  return V.dot(local, principalProduct(body.inverseInertia, local));
}
