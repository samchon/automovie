import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type { IAutoMovieStagedCurve } from "@automovie/interface";

/** A scalar cubic's acceleration is affine, so both ends cover even sub-frame peaks. */
export function checkKnee(
  { times, coefficients }: IAutoMovieStagedCurve,
  leg: number,
  limit: number,
  excessive: checkKnee.IExcess[],
): void {
  let start = times[0]!;
  for (let i = 0; i + 1 < times.length; ++i) {
    const end = times[i + 1]!;
    const left = AutoMovieGeometryCubicPieceOperations.cubicAcceleration(coefficients, 4 * i, 0);
    const right = AutoMovieGeometryCubicPieceOperations.cubicAcceleration(coefficients, 4 * i, end - start);
    if (!(Math.max(Math.abs(left), Math.abs(right)) <= limit)) excessive.push({ leg, start, end, left, right });
    start = end;
  }
}
export namespace checkKnee {
  /** A piece outside the limit, with the acceleration at each end. */
  export interface IExcess {
    readonly leg: number;
    readonly start: number;
    readonly end: number;
    readonly left: number;
    readonly right: number;
  }

  /**
   * Stretching a whole walk by one staging time tolerance divides every
   * acceleration by the same squared ratio. This is stricter than allowing
   * the same delay on any shorter phase, and never accumulates per piece.
   */
  export function limit(seconds: number, time: number): number {
    if (seconds === 0 || time === 0) return 10800;
    const stretch = 1 + time / seconds;
    return 10800 * (stretch * stretch);
  }
}
