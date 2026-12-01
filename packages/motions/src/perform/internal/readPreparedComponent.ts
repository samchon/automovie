import type { IAutoMovieMotionHumanPreparedCurve } from "@automovie/interface";

/*
 * One value of a curve's segment at a second: its polynomial in the segment's
 * own seconds by Horner's rule, held at the curve's ends outside its keys.
 */
export function readPreparedComponent(
  curve: IAutoMovieMotionHumanPreparedCurve,
  segment: number,
  value: number,
  seconds: number,
): number {
  const times: readonly number[] = curve.times;
  const t: number =
    Math.min(Math.max(seconds, times[0]!), times[times.length - 1]!) -
    times[segment]!;
  // A rotation segment holds the three values of a rotation vector.
  const values: number = curve.width === 4 ? 3 : curve.width;
  const first: number = (segment * values + value) * (curve.degree + 1);
  let result: number = curve.coefficients[first + curve.degree]!;
  for (let power: number = curve.degree - 1; power >= 0; --power)
    result = result * t + curve.coefficients[first + power]!;
  return result;
}
