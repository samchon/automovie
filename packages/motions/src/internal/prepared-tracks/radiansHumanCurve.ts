import type { IAutoMovieMotionHumanPreparedCurve } from "@automovie/interface";

import { encodeHumanRadians } from "./encodeHumanRadians";

/**
 * A degree curve's coefficients in radians.
 */
export function radiansHumanCurve(
  curve: IAutoMovieMotionHumanPreparedCurve,
): IAutoMovieMotionHumanPreparedCurve {
  const encoded: IAutoMovieMotionHumanPreparedCurve | null = encodeHumanRadians(
    curve,
  );
  if (encoded === null)
    throw new Error("Unrepresentable generated radian curve");
  return encoded;
}
