import {
  AutoMovieGeometryCurveMath64,
  AutoMovieGeometryMath,
} from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
} from "@automovie/interface";
import type { IAutoMovieRecoveryEventCurveArc } from "../contracts";

import { RecoveryRefusal } from "../operation-results/RecoveryRefusal";
import { createRecoveryEventCurve } from "./createRecoveryEventCurve";

/** Create one named straight millimetre cubic between two explicit points. */
export function createRecoveryEventLine(
  a: Readonly<AutoMovieVector3Tuple>,
  b: Readonly<AutoMovieVector3Tuple>,
  id: string,
): IAutoMovieRecoveryEventCurveArc {
  const width: number = AutoMovieGeometryMath.hypot(
    b[0] - a[0],
    b[1] - a[1],
    b[2] - a[2],
  );
  if (width <= 0)
    throw new RecoveryRefusal(
      "collapsed",
      "A named line needs positive length",
    );
  const ma: AutoMovieVector3Tuple = AutoMovieGeometryCurveMath64.clone(a),
    mb: AutoMovieVector3Tuple = AutoMovieGeometryCurveMath64.clone(b);
  return createRecoveryEventCurve({
    type: "cubicBezier",
    name: id,
    closed: false,
    unit: "mm",
    phaseUnit: "mm",
    phaseIntervals: [width],
    spans: [
      [
        a,
        AutoMovieGeometryCurveMath64.mix(ma, mb, 1 / 3),
        AutoMovieGeometryCurveMath64.mix(ma, mb, 2 / 3),
        b,
      ],
    ],
  });
}
