import { AutoMovieGeometryMatrix3 } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
} from "@automovie/interface";
import type {
  IAutoMovieRecoveryCameraChartCreation,
  IAutoMovieRecoveryMapPose,
} from "../contracts";

import { createRecoveryPixelRay } from "./createRecoveryPixelRay";
import { decomposeRecoveryHomography } from "./decomposeRecoveryHomography";

/**
 * Find the one or two camera motions behind a pixel homography of a plane.
 *
 * @param homography Row-major map of first-view pixels to second-view pixels.
 * @param first Pixels of the plane in the first view.
 * @param second Their pairs in the second view.
 */
export function solveRecoveryPlanarMotions(
  homography: readonly number[],
  first: readonly (readonly [number, number])[],
  second: readonly (readonly [number, number])[],
  charts: readonly [IAutoMovieRecoveryCameraChartCreation.IResult, IAutoMovieRecoveryCameraChartCreation.IResult],
  maxSweeps: number,
): IAutoMovieRecoveryMapPose[] {
  return decomposeRecoveryHomography(
    AutoMovieGeometryMatrix3.multiply(
      charts[1].inverse,
      AutoMovieGeometryMatrix3.multiply(homography, charts[0].matrix),
    ),
    first.map((pixel: readonly [number, number]): AutoMovieVector3Tuple =>
      createRecoveryPixelRay(charts[0].inverse, pixel),
    ),
    second.map((pixel: readonly [number, number]): AutoMovieVector3Tuple =>
      createRecoveryPixelRay(charts[1].inverse, pixel),
    ),
    maxSweeps,
  );
}
