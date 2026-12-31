import { AutoMovieGeometryBernsteinAlgebra64 } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";
import type { IAutoMovieRecoveryEventCurveArc } from "../contracts";

import { RecoveryRefusal } from "../operation-results/RecoveryRefusal";
import { computeRecoveryEventCurveKnots } from "./computeRecoveryEventCurveKnots";
import { readRecoveryEventCurveControls } from "./readRecoveryEventCurveControls";

/**
 * Partition one normalized chart. Repeated readings use owned cubic controls.
 * For a single phase derive only the controls of its piece.
 */
export function prepareRecoveryEventCurve(
  arc: IAutoMovieRecoveryEventCurveArc,
  single: boolean = false,
): (phase: number) => Readonly<AutoMovieVector3Tuple> {
  const knots = computeRecoveryEventCurveKnots(arc);
  function controls(index: number): AutoMovieVector3Tuple[] {
    return readRecoveryEventCurveControls(arc.pieces[index]!).map(
      (point): AutoMovieVector3Tuple => [...point],
    );
  }
  const saved = single ? undefined : arc.pieces.map((_, index) => controls(index));
  return (phase): Readonly<AutoMovieVector3Tuple> => {
    if (!(phase >= 0 && phase <= 1))
      throw new RecoveryRefusal("invalid-input", "Parameter is outside the declared arc");
    // Find the first right endpoint at or beyond the phase. The piece on
    // the left owns a shared knot, including for oppositely oriented spans.
    let low: number = 0;
    let high: number = knots.length - 2;
    while (low < high) {
      const mid: number = low + Math.floor((high - low) / 2);
      if (knots[mid + 1]! < phase) low = mid + 1;
      else high = mid;
    }
    const start: number = knots[low]!;
    const end: number = knots[low + 1]!;
    if (!(start <= phase && phase <= end))
      throw new RecoveryRefusal("invalid-input", "Parameter is outside the declared arc");
    const local: number = phase === start ? 0 : phase === end ? 1 : (phase - start) / (end - start);
    return AutoMovieGeometryBernsteinAlgebra64.value(saved?.[low] ?? controls(low), local);
  };
}
