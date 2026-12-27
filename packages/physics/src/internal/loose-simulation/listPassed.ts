import { AutoMovieGeometryCubicPieceOperations as Cubic } from "@automovie/geometry";

import type { ILooseEndAlong } from "./ILooseEndAlong";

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
      const length: number = times[piece + 1] - times[piece];
      const rise: number = pass * (repeats?.rise[0] ?? 0);
      const turns: readonly number[] = [
        0,
        ...Cubic.cubicTurns(coefficients, 4 * piece, 0, length),
        length,
      ];
      for (const [k, begin] of turns.slice(0, -1).entries()) {
        const end: number = turns[k + 1];
        const [first, last]: readonly number[] = [begin, end].map(
          (u) => rise + Cubic.cubicValue(coefficients, 4 * piece, u),
        );
        for (const stop of stops) {
          if (!((first -
            stop) * (last -
            stop) <=
            0) || first === last)
            continue;
          let [low, high]: [number, number] = [begin, end];
          for (let halving: number = 0; halving < HALVINGS; ++halving) {
            const middle: number = (low + high) / 2;
            const value: number = rise +
              Cubic.cubicValue(coefficients, 4 * piece, middle);
            if (value < stop === first < last) low = middle;
            else high = middle;
          }
          found.push(from + high);
        }
      }
    }
  return found;
}

/** Halvings after which the second at which a point is passed is as exact as its number. */
const HALVINGS: number = 52;
