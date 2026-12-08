import type {
  IAutoMovieMotionHumanPreparedCurve,
  IAutoMovieMotionHumanPreparedLimb,
} from "@automovie/interface";

import { prepareHumanCurve } from "../../prepared-tracks/prepareHumanCurve";
import type { ITraceKey } from "./ITraceKey";

/** Keep the continuous centre and wrist correction on the same fit clock. */
export function traceTrack(
  base: IAutoMovieMotionHumanPreparedLimb,
  keys: readonly ITraceKey[],
): IAutoMovieMotionHumanPreparedLimb {
  const nominal: IAutoMovieMotionHumanPreparedCurve = prepareHumanCurve({
    type: "vector",
    keys: keys.map(({ time, type, center }) => ({ time, type, value: center })),
  });
  const correction: IAutoMovieMotionHumanPreparedCurve = prepareHumanCurve({
    type: "vector",
    keys: keys.map(({ time, type, correction }) => ({
      time,
      type,
      value: correction,
    })),
  });
  // The two vector curves share knot times, degree and local-second basis.
  const position: IAutoMovieMotionHumanPreparedCurve = {
    ...nominal,
    coefficients: nominal.coefficients.map(
      (coefficient: number, i: number): number => coefficient + correction.coefficients[i]!,
    ),
  };
  return { ...base, position };
}
