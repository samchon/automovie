import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type { IAutoMovieStagedCurve } from "@automovie/interface";

/**
 * Check the pieces inside a span, from the right at its start and the left at its end.
 * Complete passes differ only by a constant rise. Visit each of their pieces once with
 * the first and last pass numbers. The caller checks the two outside holds separately.
 */
export function checkCurvePieces(
  { times, repeats }: IAutoMovieStagedCurve,
  start: number,
  end: number,
  check: (piece: number, from: number, to: number, first: number, last: number) => boolean,
): boolean {
  const count: number = repeats?.count ?? 1;
  const last: number = times.length - 2;
  if (end <= start || end <= times[0]! || start >= AutoMovieGeometryCubicPieceOperations.curveKnotSecond(times, last + 1, count - 1))
    return true;
  const a = AutoMovieGeometryCubicPieceOperations.locateCurvePiece(times, start, "right", count);
  const b = AutoMovieGeometryCubicPieceOperations.locateCurvePiece(times, end, "left", count);
  if (a.pass === b.pass) return visit(a.piece, b.piece, a.pass, b.pass);
  return visit(a.piece, last, a.pass, a.pass) &&
    (a.pass + 1 === b.pass || visit(0, last, a.pass + 1, b.pass - 1)) &&
    visit(0, b.piece, b.pass, b.pass);

  function visit(low: number, high: number, first: number, final: number): boolean {
    for (let piece = low; piece <= high; ++piece) {
      const from = first === a.pass && piece === a.piece ? a.seconds : 0;
      const to = final === b.pass && piece === b.piece ? b.seconds : times[piece + 1]! - times[piece]!;
      if (to > from && !check(piece, from, to, first, final)) return false;
    }
    return true;
  }
}
