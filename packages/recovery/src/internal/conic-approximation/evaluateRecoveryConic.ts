import type {
  AutoMovieVector2Tuple,
  IAutoMovieRegisteredConicArc,
} from "@automovie/interface";

/**
 * Evaluates saved positive-weight rational Bernstein controls in the
 * millimetre plane.
 */
export function evaluateRecoveryConic(
  arc: IAutoMovieRegisteredConicArc,
  u: number,
): Readonly<AutoMovieVector2Tuple> {
  const omU: number = 1 - u;
  const a: number = omU * omU;
  const b: number = 2 * arc.weight * u * omU;
  const c: number = u * u;
  const denominator: number = a + b + c;
  return [
    (a * arc.controls[0][0] +
      b * arc.controls[1][0] +
      c * arc.controls[2][0]) /
      denominator,
    (a * arc.controls[0][1] +
      b * arc.controls[1][1] +
      c * arc.controls[2][1]) /
      denominator,
  ];
}
