import {
  AutoMovieEngineMath,
  AutoMovieEngineMotionBound,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanPreparedCurve,
  IAutoMovieMotionInterval,
} from "@automovie/interface";

import { coversCell } from "./coversCell";

/** Bound the angular speed of one displayed affine or cubic yaw cell. */
export function yawRate(
  {
    width,
    degree,
    times,
    origins,
    coefficients,
  }: IAutoMovieMotionHumanPreparedCurve,
  window: IAutoMovieMotionInterval,
): number | undefined {
  const [qx, qy, qz, qw] = origins ?? [];
  const stride: number = degree + 1;
  if (
    width !== 4 ||
    (degree !== 1 && degree !== 3) ||
    !coversCell(times, window) ||
    coefficients.length !== 3 * stride ||
    qx !== 0 ||
    qy !== 0 ||
    qz !== 0 ||
    (qw !== 1 && qw !== -1) ||
    coefficients[stride] !== 0 ||
    coefficients.some(
      (value, index): boolean =>
        (index < stride || index >= 2 * stride) && value !== 0,
    )
  )
    return undefined;
  const span: number = times[1]! - times[0]!;
  if (span <= 0 || span === Infinity) return undefined;
  if (degree === 1) {
    const rate: number = Math.abs(coefficients[stride + 1]!);
    return rate > 0 && rate * span <= Math.PI / 2 ? rate : undefined;
  }

  // The displayed yaw is a1*s + a2*s² + a3*s³ from the cell's origin.
  // Bound |yaw'| over the closed cell by the absolute derivative terms,
  // rounding the elapsed span, products and sums upward.
  const seconds: number = AutoMovieEngineMath.adjacentFloat64(span, true);
  const cubic: number | undefined = AutoMovieEngineMotionBound.chainSpeed(
    0,
    [3],
    [Math.abs(coefficients[stride + 3]!)],
  );
  if (cubic === undefined) return undefined;
  const tail: number | undefined = AutoMovieEngineMotionBound.chainSpeed(
    0,
    [2, cubic],
    [Math.abs(coefficients[stride + 2]!), seconds],
  );
  if (tail === undefined) return undefined;
  const rate: number | undefined = AutoMovieEngineMotionBound.chainSpeed(
    Math.abs(coefficients[stride + 1]!),
    [tail],
    [seconds],
  );
  if (rate === undefined || rate === 0) return undefined;
  const angle: number | undefined = AutoMovieEngineMotionBound.chainSpeed(
    0,
    [rate],
    [seconds],
  );
  return angle !== undefined && angle <= Math.PI / 2 ? rate : undefined;
}
