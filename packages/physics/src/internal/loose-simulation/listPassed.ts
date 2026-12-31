import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";

import type { ILooseEndAlong } from "./ILooseEndAlong";
import { solveCubicBetween } from "./solveCubicBetween";

/**
 * List the seconds at which a place that goes along a cord passes a point of it, in no order. Between two of them it
 * lies on one piece.
 */
export function listPassed(
  { at: { times, coefficients, repeats }, reaches }: ILooseEndAlong,
  start: number = -Infinity,
  end: number = Infinity,
): readonly number[] {
  if (reaches.length < 2) return [];
  const count = repeats?.count ?? 1;
  const rise = repeats?.rise[0] ?? 0;
  const low = AutoMovieGeometryCubicPieceOperations.locateCurvePiece(times, start, "left", count);
  const high = AutoMovieGeometryCubicPieceOperations.locateCurvePiece(times, end, "right", count);
  const found: number[] = [];
  // A repeated piece has the same turns every time. Its values at a turn are monotone
  // in the pass number, so only the passes straddling a cord point need a root.
  const single = low.pass === high.pass;
  for (let piece = single ? low.piece : 0; piece <= (single ? high.piece : times.length - 2); ++piece) {
    const first = low.pass + (piece < low.piece ? 1 : 0);
    const last = high.pass - (piece > high.piece ? 1 : 0);
    if (first > last) continue;
    const length = times[piece + 1]! - times[piece]!;
    const base = 4 * piece;
    const c0 = coefficients[base]!;
    const c1 = coefficients[base + 1]!;
    const c2 = coefficients[base + 2]!;
    const c3 = coefficients[base + 3]!;
    const turns = [0, ...AutoMovieGeometryCubicPieceOperations.cubicTurns(coefficients, base, 0, length), length];
    const change = (t: number): number => t * (c1 + t * (c2 + t * c3));
    for (let k = 1; k < turns.length; ++k) {
      const begin = turns[k - 1]!;
      const finish = turns[k]!;
      const a = change(begin);
      const b = change(finish);
      if (a === b) continue;
      const least = (pass: number): number => pass * rise + c0 + Math.min(a, b);
      const most = (pass: number): number => pass * rise + c0 + Math.max(a, b);
      const minimum = least(rise < 0 ? last : first);
      const maximum = most(rise < 0 ? first : last);
      const from = lower(1, reaches.length, (i) => reaches[i]!.from >= minimum);
      for (let i = from; i < reaches.length && reaches[i]!.from <= maximum; ++i) {
        const stop = reaches[i]!.from;
        const initial = rise === 0 ? first :
          lower(first, last + 1, (p) => rise < 0 ? least(p) <= stop : most(p) >= stop);
        for (let pass = initial; pass <= last; ++pass) {
          const bottom = least(pass);
          const top = most(pass);
          if (bottom > stop || top < stop) break;
          if (bottom === top) continue;
          const origin = AutoMovieGeometryCubicPieceOperations.curveKnotSecond(times, piece, pass);
          const within = Math.max(SHARE_TOLERANCE * length, Number.EPSILON * Math.max(1, Math.abs(origin), length));
          const second = origin + solveCubicBetween([pass * rise + c0 - stop, c1, c2, c3], begin, finish, within);
          if (second >= start && second <= end) found.push(second);
        }
      }
    }
  }
  return found;

  function lower(left: number, right: number, reached: (index: number) => boolean): number {
    while (left < right) {
      const mid = left + Math.floor((right - left) / 2);
      if (reached(mid)) right = mid;
      else left = mid + 1;
    }
    return left;
  }
}

/** Dimensionless piece-length tolerance for safeguarded Newton on each monotone sub-span. */
const SHARE_TOLERANCE: number = 1e-8;
