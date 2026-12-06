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
  const terms: number = degree + 1;
  const stride: number = values * terms;
  const offset: number = value * terms;
  if (degree === 0)
    return (segment: number): number => coefficients[segment * values + value]!;
  if (degree === 1)
    return (segment: number, t: number): number => {
      const local: number = Math.min(Math.max(t, start), end) - times[segment]!;
      const first: number = segment * stride + offset;
      return coefficients[first + 1]! * local + coefficients[first]!;
    };
  if (degree === 3)
    return (segment: number, t: number): number => {
      const local: number = Math.min(Math.max(t, start), end) - times[segment]!;
      const first: number = segment * stride + offset;
      return (
        ((coefficients[first + 3]! * local + coefficients[first + 2]!) * local +
          coefficients[first + 1]!) *
          local +
        coefficients[first]!
      );
    };
  return (segment: number, t: number): number => {
    const local: number = Math.min(Math.max(t, start), end) - times[segment]!;
    const first: number = segment * stride + offset;
    let result: number = coefficients[first + degree]!;
    for (let power: number = degree - 1; power >= 0; --power)
      result = result * local + coefficients[first + power]!;
    return result;
  };
}
