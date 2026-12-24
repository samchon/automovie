import type {
  IAutoMovieRecoveryEventCurveArc,
  IAutoMovieRecoveryEventCurvePiece,
} from "@automovie/interface";

import { RecoveryRefusal } from "../operation-results/RecoveryRefusal";
import { computeRecoveryEventCurveKnots } from "./computeRecoveryEventCurveKnots";

/** Restrict a path to an increasing interval within its normalized chart. */
export function restrictRecoveryEventCurve(
  arc: IAutoMovieRecoveryEventCurveArc,
  a: number,
  b: number,
): IAutoMovieRecoveryEventCurveArc {
  if (a < 0 || a >= b || b > 1)
    throw new RecoveryRefusal(
      "invalid-input",
      "An increasing normalized interval is required",
    );
  const q: number[] = computeRecoveryEventCurveKnots(arc),
    pieces: IAutoMovieRecoveryEventCurvePiece[] = [];
  for (let i: number = 0; i < arc.pieces.length; i++) {
    const x: number = Math.max(a, q[i]!),
      y: number = Math.min(b, q[i + 1]!);
    if (x >= y) continue;
    const p: IAutoMovieRecoveryEventCurvePiece = arc.pieces[i]!,
      lo: number = x === q[i] ? 0 : (x - q[i]!) / (q[i + 1]! - q[i]!),
      hi: number = y === q[i + 1] ? 1 : (y - q[i]!) / (q[i + 1]! - q[i]!);
    function phase(t: number): number {
      return t === 0
        ? p.source.start
        : t === 1
          ? p.source.end
          : p.source.start + (p.source.end - p.source.start) * t;
    }
    pieces.push({
      ...p,
      width: y - x,
      source: { ...p.source, start: phase(lo), end: phase(hi) },
    });
  }
  if (!pieces.length)
    throw new RecoveryRefusal("collapsed", "Empty curve interval");
  return { id: arc.id, closed: false, pieces };
}
