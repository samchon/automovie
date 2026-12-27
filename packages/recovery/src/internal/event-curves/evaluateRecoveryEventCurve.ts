import { AutoMovieGeometryBernsteinAlgebra64 } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
} from "@automovie/interface";
import type { IAutoMovieRecoveryEventCurveArc } from "../contracts";

import { RecoveryRefusal } from "../operation-results/RecoveryRefusal";
import { computeRecoveryEventCurveKnots } from "./computeRecoveryEventCurveKnots";
import { readRecoveryEventCurveControls } from "./readRecoveryEventCurveControls";

/** Evaluate the arc at one normalized phase from zero to one. */
export function evaluateRecoveryEventCurve(
  arc: IAutoMovieRecoveryEventCurveArc,
  t: number,
): Readonly<AutoMovieVector3Tuple> {
  const q: number[] = computeRecoveryEventCurveKnots(arc);
  const index: number = q.findIndex(
    (u: number, i: number): boolean =>
      i + 1 < q.length && t >= u && t <= q[i + 1]!,
  );
  if (index < 0)
    throw new RecoveryRefusal(
      "invalid-input",
      "Parameter is outside the declared arc",
    );
  const local: number =
    t === q[index]
      ? 0
      : t === q[index + 1]
        ? 1
        : (t - q[index]!) / (q[index + 1]! - q[index]!);
  return AutoMovieGeometryBernsteinAlgebra64.value(
    readRecoveryEventCurveControls(arc.pieces[index]!).map(
      (point: Readonly<AutoMovieVector3Tuple>): AutoMovieVector3Tuple => [
        ...point,
      ],
    ),
    local,
  );
}
