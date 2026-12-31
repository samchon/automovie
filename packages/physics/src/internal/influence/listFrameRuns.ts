import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type { IAutoMovieStagedCurve } from "@automovie/interface";

import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";

/**
 * List the knots within the closed interval as one ascending run for each curve, retaining both sides of
 * a repeated pass boundary.
 *
 * A caller that joins the knots of several curves merges the runs and need not sort them again.
 */
export function listFrameRuns(
  source: AutoMoviePhysicsInfluencePreparing.IFrame | AutoMoviePhysicsInfluencePreparing.IMove | IAutoMovieStagedCurve | null,
  start: number = -Infinity,
  end: number = Infinity,
): number[][] {
  if (!source) return [];
  if ("times" in source) {
    const { times, repeats } = source;
    const count = repeats?.count ?? 1;
    const first = AutoMovieGeometryCubicPieceOperations.locateCurvePiece(times, start, "left", count);
    const last = AutoMovieGeometryCubicPieceOperations.locateCurvePiece(times, end, "right", count);
    const knots: number[] = [];
    for (let pass = first.pass; pass <= last.pass; ++pass) {
      const final = pass === last.pass ? last.piece + 1 : times.length - 1;
      for (let k = pass === first.pass ? first.piece : 0; k <= final; ++k) {
        const second = AutoMovieGeometryCubicPieceOperations.curveKnotSecond(times, k, pass);
        if (second >= start && second <= end) knots.push(second);
      }
    }
    return [knots];
  }
  if ("type" in source)
    return source.type === "moves" ? listFrameRuns(source.move, start, end) : source.type === "made" ? source.members.flatMap((
      { frame },
    ) => listFrameRuns(frame, start, end)) : [];
  return [
    ...listFrameRuns(source.place, start, end),
    ...listFrameRuns(source.attitude, start, end),
  ];
}
