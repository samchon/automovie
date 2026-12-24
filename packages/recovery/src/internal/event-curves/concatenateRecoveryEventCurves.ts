import type {
  IAutoMovieRecoveryEventCurveArc,
  IAutoMovieRecoveryEventCurvePiece,
} from "@automovie/interface";

import { RecoveryRefusal } from "../operation-results/RecoveryRefusal";
import { computeRecoveryEventCurveKnots } from "./computeRecoveryEventCurveKnots";
import { readRecoveryEventCurveControls } from "./readRecoveryEventCurveControls";
import { sameRecoveryCurvePoint } from "./sameRecoveryCurvePoint";

/** Join nonempty arcs under the requested name in input order. */
export function concatenateRecoveryEventCurves(
  arcs: readonly IAutoMovieRecoveryEventCurveArc[],
  id: string,
): IAutoMovieRecoveryEventCurveArc {
  if (!id.trim() || !arcs.length)
    throw new RecoveryRefusal(
      "invalid-input",
      "A composite needs a name and nonempty paths",
    );
  for (const arc of arcs) computeRecoveryEventCurveKnots(arc);
  for (let i: number = 1; i < arcs.length; i++)
    if (
      !sameRecoveryCurvePoint(
        readRecoveryEventCurveControls(arcs[i - 1]!.pieces.at(-1)!)[3],
        readRecoveryEventCurveControls(arcs[i]!.pieces[0]!)[0],
      )
    )
      throw new RecoveryRefusal(
        "conflict",
        "Composite paths must share an exact endpoint coefficient",
      );
  return {
    id,
    closed: false,
    pieces: arcs.flatMap(
      (
        arc: IAutoMovieRecoveryEventCurveArc,
      ): IAutoMovieRecoveryEventCurvePiece[] => arc.pieces,
    ),
  };
}
