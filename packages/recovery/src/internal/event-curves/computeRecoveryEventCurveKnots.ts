import type {
  IAutoMovieRecoveryEventCurveArc,
  IAutoMovieRecoveryEventCurvePiece,
} from "@automovie/interface";

import { RecoveryRefusal } from "../operation-results/RecoveryRefusal";

/** Return an owned normalized partition from zero to one. */
export function computeRecoveryEventCurveKnots(
  arc: IAutoMovieRecoveryEventCurveArc,
): number[] {
  if (
    !arc.pieces.length ||
    arc.pieces.some(
      (piece: IAutoMovieRecoveryEventCurvePiece): boolean => piece.width <= 0,
    )
  )
    throw new RecoveryRefusal(
      "invalid-input",
      "An arc requires positive piece widths",
    );
  if (arc.canonicalKnots) {
    const q: number[] = arc.canonicalKnots;
    if (q.length !== arc.pieces.length + 1 || q[0] !== 0 || q.at(-1) !== 1)
      throw new RecoveryRefusal(
        "invalid-input",
        "Canonical arc knots must be strictly increasing from zero to one",
      );
    for (let i: number = 1; i < q.length; i++)
      if (q[i]! <= q[i - 1]!)
        throw new RecoveryRefusal(
          "invalid-input",
          "Canonical arc knots must be strictly increasing from zero to one",
        );
    return [...q];
  }
  const total: number = arc.pieces.reduce(
    (sum: number, p: IAutoMovieRecoveryEventCurvePiece): number =>
      sum + p.width,
    0,
  );
  const q: number[] = [0];
  let sum: number = 0;
  for (const p of arc.pieces) {
    sum += p.width;
    q.push(sum / total);
  }
  q[q.length - 1] = 1;
  if (q.some((u: number, i: number): boolean => i > 0 && u <= q[i - 1]!))
    throw new RecoveryRefusal(
      "collapsed",
      "Positive widths must retain a representable strict partition",
    );
  return q;
}
