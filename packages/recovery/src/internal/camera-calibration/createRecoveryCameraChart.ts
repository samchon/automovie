import { AutoMovieGeometryMatrix3 } from "@automovie/geometry";
import type {
  IAutoMovieResult,
} from "@automovie/interface";
import type {
  IAutoMovieRecoveryCameraChartCreation,
  IAutoMovieRecoveryCameraPairInput,
  IAutoMovieRecoveryError,
} from "../contracts";

import { refuseRecoveryAdmission } from "../operation-results/refuseRecoveryAdmission";

/**
 * Construct row-major pinhole calibration and analytic inverse from admitted
 * focal lengths, skew and principal point in pixels. Integer coordinates
 * identify pixel centres. Nonpositive focal lengths or pixel increments lost
 * in the binary64 round trip prevent calibration.
 */
export function createRecoveryCameraChart(
  view: Pick<IAutoMovieRecoveryCameraPairInput["views"][number], "width" | "height" | "camera">,
  path: string = "$input.camera",
): IAutoMovieResult<IAutoMovieRecoveryCameraChartCreation.IResult, IAutoMovieRecoveryError.IAdmission, null> {
  function refuse(
    reason: string,
  ): IAutoMovieResult.IFailure<null, IAutoMovieRecoveryError.IAdmission> {
    return refuseRecoveryAdmission(
      path,
      view.camera,
      "An invertible pinhole chart with distinct image-axis increments.",
      reason,
      "Use positive focal lengths and a calibration that resolves individual pixels.",
    );
  }
  const [fx, fy]: [number, number] = view.camera.focalPx;
  const [cx, cy]: [number, number] = view.camera.principalPointPx;
  const skew: number = view.camera.skewPx;
  const sx: number = 1 / fx,
    sy: number = 1 / fy,
    skewRatio: number = skew / fy;
  const matrix: number[] = [fx, skew, cx, 0, fy, cy, 0, 0, 1];
  const inverse: number[] = [
    sx,
    -skewRatio * sx,
    (skewRatio * cy - cx) * sx,
    0,
    sy,
    -cy * sy,
    0,
    0,
    1,
  ];
  // Detects arithmetic overflow in the analytic inverse calibration matrix.
  if (
    fx <= 0 ||
    fy <= 0 ||
    inverse.some((v: number): boolean => Math.abs(v) === Infinity)
  )
    return refuse(
      "camera-chart: pinhole calibration inverse is not representable",
    );
  const coordinates: [number, number][] = [
    [0, 0],
    [1, 0],
    [0, 1],
    [view.width - 1, 0],
    [view.width - 1, view.height - 1],
  ];
  const rays: [number, number, number][] = [];
  /**
   * What rounding can add to one coordinate of `K (K^-1 p)`. Each of the two
   * products sums three terms, which bounds the error by `6 eps |K| |K^-1| |p|`.
   */
  function boundRounding(point: readonly number[], axis: number): number {
    let sum: number = 0;
    for (let k: number = 0; k < 3; k++)
      for (let j: number = 0; j < 3; j++)
        sum +=
          Math.abs(matrix[3 * axis + k]! * inverse[3 * k + j]! * [...point, 1][j]!);
    return 6 * Number.EPSILON * sum;
  }
  for (const point of coordinates) {
    const ray: [number, number, number] = AutoMovieGeometryMatrix3.apply(
      inverse,
      [...point, 1],
    );
    const back: [number, number, number] = AutoMovieGeometryMatrix3.apply(
      matrix,
      ray,
    );
    // Detects arithmetic overflow in the round-trip pixel projection.
    if (
      back.some((v: number): boolean => Math.abs(v) === Infinity) ||
      ray.some((v: number): boolean => Math.abs(v) === Infinity) ||
      // A pixel keeps its identity while the rounding stays within half a pixel.
      [0, 1].some((axis: number): boolean => {
        const bound: number = boundRounding(point, axis);
        return bound >= 0.5 || Math.abs(back[axis]! - point[axis]!) > bound;
      }) ||
      back[2] !== 1
    )
      return refuse(
        "camera-chart: supplied pixel-centre round trip loses image increments",
      );
    rays.push(ray);
  }
  if (rays[1]![0] <= rays[0]![0] || rays[2]![1] <= rays[0]![1])
    return refuse(
      "camera-chart: distinct image-axis increments are not representable",
    );
  return { success: true, value: { matrix, inverse } };
}
