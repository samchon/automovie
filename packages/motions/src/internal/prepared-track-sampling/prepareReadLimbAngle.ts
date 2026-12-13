import type { IAutoMovieMotionHumanPreparedCurve } from "@automovie/interface";

import type { IPreparedLimbAngle } from "./IPreparedLimbAngle";
import { prepareReadPreparedScalar } from "./prepareReadPreparedScalar";

/**
 * Bind one limb angle in radians. Only a constant proven by the written
 * coefficients may supply the chain's reference twist. Matching endpoints
 * alone say nothing about a moving cubic or quintic between them.
 */
export function prepareReadLimbAngle(
  curve: IAutoMovieMotionHumanPreparedCurve,
): IPreparedLimbAngle {
  const { coefficients, stops, degree }: IAutoMovieMotionHumanPreparedCurve = curve;
  const value: number | undefined = (stops ?? coefficients)[0];
  const terms: number = degree + 1;
  if (value !== undefined && Number.isFinite(value) &&
      (stops !== undefined
        ? stops.every((x: number): boolean => Object.is(x, value))
        : !Object.is(value, -0) &&
          coefficients.every((x: number, i: number): boolean =>
            Object.is(x, i % terms === 0 ? value : 0))))
    return { read: (): number => value, constant: value };
  return { read: prepareReadPreparedScalar(curve) };
}
