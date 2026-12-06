import type { IAutoMovieMotionHumanPreparedCurve } from "@automovie/interface";

import { prepareFindPreparedSegment } from "./prepareFindPreparedSegment";

/**
 * A width-3 curve's value at a second directly as a 3-number tuple, avoiding
 * an intermediate `{ x, y, z }` vector allocation when writing joint channels.
 */
export function prepareReadPreparedTuple(
  curve: IAutoMovieMotionHumanPreparedCurve,
): (t: number) => readonly [number, number, number] {
  const find: (t: number) => number = prepareFindPreparedSegment(curve);
  const { times, degree, coefficients }: IAutoMovieMotionHumanPreparedCurve =
    curve;
  const start: number = times[0]!;
  const end: number = times[times.length - 1]!;
  const values: number = curve.width === 4 ? 3 : curve.width;
  if (degree === 0)
    return (t: number): readonly [number, number, number] => {
      const base: number = find(t) * values;
      return [
        coefficients[base]!,
        coefficients[base + 1]!,
        coefficients[base + 2]!,
      ];
    };
  const terms: number = degree + 1;
  const stride: number = values * terms;
  if (degree === 1)
    return (t: number): readonly [number, number, number] => {
      const segment: number = find(t);
      const local: number = Math.min(Math.max(t, start), end) - times[segment]!;
      const b0: number = segment * stride;
      const b1: number = b0 + 2;
      const b2: number = b0 + 4;
      return [
        coefficients[b0 + 1]! * local + coefficients[b0]!,
        coefficients[b1 + 1]! * local + coefficients[b1]!,
        coefficients[b2 + 1]! * local + coefficients[b2]!,
      ];
    };
  if (degree === 3)
    return (t: number): readonly [number, number, number] => {
      const segment: number = find(t);
      const local: number = Math.min(Math.max(t, start), end) - times[segment]!;
      const b0: number = segment * stride;
      const b1: number = b0 + 4;
      const b2: number = b0 + 8;
      return [
        ((coefficients[b0 + 3]! * local + coefficients[b0 + 2]!) * local +
          coefficients[b0 + 1]!) *
          local +
          coefficients[b0]!,
        ((coefficients[b1 + 3]! * local + coefficients[b1 + 2]!) * local +
          coefficients[b1 + 1]!) *
          local +
          coefficients[b1]!,
        ((coefficients[b2 + 3]! * local + coefficients[b2 + 2]!) * local +
          coefficients[b2 + 1]!) *
          local +
          coefficients[b2]!,
      ];
    };
  return (t: number): readonly [number, number, number] => {
    const segment: number = find(t);
    const local: number = Math.min(Math.max(t, start), end) - times[segment]!;
    const b0: number = segment * stride;
    const b1: number = b0 + terms;
    const b2: number = b1 + terms;
    let rx: number = coefficients[b0 + degree]!;
    let ry: number = coefficients[b1 + degree]!;
    let rz: number = coefficients[b2 + degree]!;
    for (let power: number = degree - 1; power >= 0; --power) {
      rx = rx * local + coefficients[b0 + power]!;
      ry = ry * local + coefficients[b1 + power]!;
      rz = rz * local + coefficients[b2 + power]!;
    }
    return [rx, ry, rz];
  };
}
