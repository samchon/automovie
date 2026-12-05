import type { IAutoMovieMotionHumanPreparedCurve } from "@automovie/interface";

/**
 * One value of a curve's segment at a second: its polynomial in the segment's
 * own seconds by Horner's rule, held at the curve's ends outside its keys.
 */
export function prepareReadPreparedComponent(
  curve: IAutoMovieMotionHumanPreparedCurve,
  value: number,
): (segment: number, t: number) => number {
  const { times, degree, coefficients }: IAutoMovieMotionHumanPreparedCurve =
    curve;
  const start: number = times[0]!;
  const end: number = times[times.length - 1]!;
  // A rotation segment holds the three values of a rotation vector.
  const values: number = curve.width === 4 ? 3 : curve.width;
  return (segment: number, t: number): number => {
    const local: number = Math.min(Math.max(t, start), end) - times[segment]!;
    const first: number = (segment * values + value) * (degree + 1);
    let result: number = coefficients[first + degree]!;
    for (let power: number = degree - 1; power >= 0; --power)
      result = result * local + coefficients[first + power]!;
    return result;
  };
}
