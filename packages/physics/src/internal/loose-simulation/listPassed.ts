import { AutoMovieGeometryCubicPieceOperations as Cubic } from "@automovie/geometry";

import type { ILooseEndAlong } from "./ILooseEndAlong";
import { solveCubicBetween } from "./solveCubicBetween";

/**
 * List the seconds at which a place that goes along a cord passes a point of it, in no order. Between two of them it
 * lies on one piece.
 */
export function listPassed(
  { at: { times, coefficients, repeats }, reaches }: ILooseEndAlong,
): readonly number[] {
  const stops: readonly number[] = reaches.slice(1).map(({ from }) => from);
  const found: number[] = [];
  for (let pass: number = 0; pass < (repeats?.count ?? 1); ++pass)
    for (let piece: number = 0; piece + 1 < times.length; ++piece) {
      const from: number = Cubic.curveKnotSecond(times, piece, pass);
      const length: number = times[piece + 1]! - times[piece]!;
      const rise: number = pass * (repeats?.rise[0] ?? 0);
      const base: number = 4 * piece;
      const c0: number = coefficients[base]!;
      const c1: number = coefficients[base + 1]!;
      const c2: number = coefficients[base + 2]!;
      const c3: number = coefficients[base + 3]!;
      const within: number = Math.max(SHARE_TOLERANCE * length, Number.EPSILON * Math.max(1, Math.abs(from), length));
      const turns: readonly number[] = [
        0,
        ...Cubic.cubicTurns(coefficients, base, 0, length),
        length,
      ];
      for (const [k, begin] of turns.slice(0, -1).entries()) {
        const end: number = turns[k + 1]!;
        const first: number = rise + c0 + begin * (c1 + begin * (c2 + begin * c3));
        const last: number = rise + c0 + end * (c1 + end * (c2 + end * c3));
        for (const stop of stops) {
          if (!((first - stop) * (last - stop) <= 0) || first === last)
            continue;
          const root: number = solveCubicBetween(
            [rise + c0 - stop, c1, c2, c3],
            begin,
            end,
            within,
          );
          found.push(from + root);
        }
      }
    }
  return found;
}

/** Dimensionless piece-length tolerance for safeguarded Newton on each monotone sub-span. */
const SHARE_TOLERANCE: number = 1e-8;
