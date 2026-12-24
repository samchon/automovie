import type { IAutoMovieRecoveryEventCurveArc } from "@automovie/interface";

import { RecoveryRefusal } from "../operation-results/RecoveryRefusal";
import { computeRecoveryEventCurveKnots } from "./computeRecoveryEventCurveKnots";
import { readRecoveryEventCurveControls } from "./readRecoveryEventCurveControls";
import { sameRecoveryCurvePoint } from "./sameRecoveryCurvePoint";

/** Move a closed path's normalized phase origin to an existing knot. */
export function rotateRecoveryEventCurveAtKnot(
  arc: IAutoMovieRecoveryEventCurveArc,
  index: number,
): IAutoMovieRecoveryEventCurveArc {
  const q: number[] = computeRecoveryEventCurveKnots(arc);
  if (
    index < 0 ||
    index >= arc.pieces.length ||
    !sameRecoveryCurvePoint(readRecoveryEventCurveControls(arc.pieces[0]!)[0], readRecoveryEventCurveControls(arc.pieces.at(-1)!)[3])
  )
    throw new RecoveryRefusal(
      "invalid-input",
      "A periodic rotation must address an existing knot of a closed path",
    );
  const out: IAutoMovieRecoveryEventCurveArc = {
    ...arc,
    pieces: [...arc.pieces.slice(index), ...arc.pieces.slice(0, index)],
  };
  if (arc.canonicalKnots) {
    const offset: number = q[index]!;
    out.canonicalKnots = [
      ...q.slice(index, -1).map((u: number): number => u - offset),
      ...q.slice(0, index).map((u: number): number => 1 - offset + u),
      1,
    ];
    out.canonicalKnots[0] = 0;
    computeRecoveryEventCurveKnots(out);
  }
  return out;
}
