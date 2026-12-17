import type {
  AutoMovieVector2Tuple,
  AutoMovieVector3Tuple,
} from "@automovie/interface";

import type { IRecoveryMapProjectionChart } from "./IRecoveryMapProjectionChart";

/**
 * Evaluate the calibrated pixel and the gradient in camera coordinates.
 * Depth must be admitted before homogeneous division.
 * Write normalized coordinates only when a caller requests the ray.
 */
export function evaluateRecoveryMapProjectionChart(
  [xPhysical, yPhysical, depth]: Readonly<AutoMovieVector3Tuple>,
  intrinsic: readonly number[],
  ray?: AutoMovieVector2Tuple,
): IRecoveryMapProjectionChart {
  const x: number = xPhysical / depth;
  const y: number = yPhysical / depth;
  if (ray !== undefined) {
    ray[0] = x;
    ray[1] = y;
  }
  return {
    pixel: [
      intrinsic[0]! * x + intrinsic[1]! * y + intrinsic[2]!,
      intrinsic[4]! * y + intrinsic[5]!,
    ],
    gradient: [
      [
        intrinsic[0]! / depth,
        intrinsic[1]! / depth,
        -(intrinsic[0]! * x + intrinsic[1]! * y) / depth,
      ],
      [0, intrinsic[4]! / depth, (-intrinsic[4]! * y) / depth],
    ],
  };
}
