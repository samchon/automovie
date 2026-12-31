import type { AutoMovieVector3Tuple } from "@automovie/interface";
import type { IAutoMovieRecoveryEventCurveArc } from "../contracts";

import { prepareRecoveryEventCurve } from "./prepareRecoveryEventCurve";

/** Evaluate a single phase without preparing the other pieces. */
export function evaluateRecoveryEventCurve(
  arc: IAutoMovieRecoveryEventCurveArc,
  t: number,
): Readonly<AutoMovieVector3Tuple> {
  return prepareRecoveryEventCurve(arc, true)(t);
}
