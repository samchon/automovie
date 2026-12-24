import type {
  IAutoMovieRecoveryEventCurveArc,
  IAutoMovieRecoveryEventCurvePiece,
} from "@automovie/interface";

import { RecoveryRefusal } from "../operation-results/RecoveryRefusal";
import { restrictRecoveryEventCurve } from "./restrictRecoveryEventCurve";

/**
 * Read one native-span occurrence for a nonempty interval of an arc's
 * normalized chart.
 */
export function restrictRecoveryEventCurvePiece(
  arc: IAutoMovieRecoveryEventCurveArc,
  a: number,
  b: number,
): IAutoMovieRecoveryEventCurvePiece {
  const part: IAutoMovieRecoveryEventCurveArc = restrictRecoveryEventCurve(
    arc,
    a,
    b,
  );
  if (part.pieces.length !== 1)
    throw new RecoveryRefusal(
      "invalid-input",
      "A cubic chart cell crosses an undeclared native knot",
    );
  return part.pieces[0]!;
}
