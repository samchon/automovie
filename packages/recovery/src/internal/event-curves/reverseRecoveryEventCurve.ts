import type {
  IAutoMovieRecoveryEventCurveArc,
  IAutoMovieRecoveryEventCurvePiece,
} from "@automovie/interface";

import { computeRecoveryEventCurveKnots } from "./computeRecoveryEventCurveKnots";

/** Reverse path order and the orientation of every native occurrence. */
export function reverseRecoveryEventCurve(
  arc: IAutoMovieRecoveryEventCurveArc,
): IAutoMovieRecoveryEventCurveArc {
  const q: number[] = computeRecoveryEventCurveKnots(arc);
  const out: IAutoMovieRecoveryEventCurveArc = {
    ...arc,
    pieces: arc.pieces
      .slice()
      .reverse()
      .map(
        (
          p: IAutoMovieRecoveryEventCurvePiece,
        ): IAutoMovieRecoveryEventCurvePiece => ({
          ...p,
          source: { ...p.source, start: p.source.end, end: p.source.start },
        }),
      ),
  };
  if (arc.canonicalKnots) {
    out.canonicalKnots = q
      .reverse()
      .map((u: number, i: number): number =>
        i === 0 ? 0 : i === arc.pieces.length ? 1 : 1 - u,
      );
    computeRecoveryEventCurveKnots(out);
  }
  return out;
}
