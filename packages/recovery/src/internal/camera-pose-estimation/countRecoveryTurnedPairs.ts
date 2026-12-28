import { AutoMovieGeometryMatrix3 } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
} from "@automovie/interface";
import type { IAutoMovieRecoveryCameraChartCreation } from "../contracts";

import { measureRecoveryHomographyError } from "../image-calibration/measureRecoveryHomographyError";
import { createRecoveryPixelRay } from "./createRecoveryPixelRay";
import { fitRecoveryCameraTurn } from "./fitRecoveryCameraTurn";

/**
 * Fit a rotation alone to pixel pairs and count those it explains.
 *
 * A camera that only turned moves every pixel by one map, whatever its depth.
 * Pairs that such a map explains say nothing about a baseline.
 *
 * @returns The rotation and the pairs within the transfer limit, or null when
 *   the rays leave the rotation open.
 */
export function countRecoveryTurnedPairs(
  first: readonly (readonly [number, number])[],
  second: readonly (readonly [number, number])[],
  charts: readonly [IAutoMovieRecoveryCameraChartCreation.IResult, IAutoMovieRecoveryCameraChartCreation.IResult],
  maximumTransferPx: number,
  maxSweeps: number,
): { rotation: number[]; count: number } | null {
  const rotation: number[] | null = fitRecoveryCameraTurn(
    first.map((pixel: readonly [number, number]): AutoMovieVector3Tuple =>
      createRecoveryPixelRay(charts[0].inverse, pixel),
    ),
    second.map((pixel: readonly [number, number]): AutoMovieVector3Tuple =>
      createRecoveryPixelRay(charts[1].inverse, pixel),
    ),
    maxSweeps,
  );
  if (rotation === null) return null;
  const { multiply, transpose } = AutoMovieGeometryMatrix3;
  const matrix: number[] = multiply(
    charts[1].matrix,
    multiply(rotation, charts[0].inverse),
  ),
    inverse: number[] = multiply(
      charts[0].matrix,
      multiply(transpose(rotation), charts[1].inverse),
    );
  if (first.length !== second.length)
    throw new Error("camera-homography: paired transfer points required");
  const model = { matrix, inverse };
  let count: number = 0;
  for (let at = 0; at < first.length; at++) {
    const distance: number | null = measureRecoveryHomographyError(model, first[at]!, second[at]!);
    if (distance !== null && distance <= maximumTransferPx) count++;
  }
  return { rotation, count };
}
