import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type { IAutoMovieStagedCurve } from "@automovie/interface";

import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";

/** List knots within the closed interval, retaining both sides of a repeated pass boundary. */
export function listFrameSeconds(
  source: AutoMoviePhysicsInfluencePreparing.IFrame | AutoMoviePhysicsInfluencePreparing.IMove | IAutoMovieStagedCurve | null,
  start: number = -Infinity,
  end: number = Infinity,
): number[] {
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
    return knots;
  }
  if ("type" in source)
    return source.type === "moves" ? listFrameSeconds(source.move, start, end) : source.type === "made" ? source.members.flatMap((
      { frame },
    ) => listFrameSeconds(frame, start, end)) : [];
  return [
    ...listFrameSeconds(source.place, start, end),
    ...listFrameSeconds(source.attitude, start, end),
  ];
}
