import type {
  IAutoMovieMotionHumanPreparedCurve,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import { prepareFindPreparedSegment } from "./prepareFindPreparedSegment";

/**
 * A width-4 curve's rotation at a second: the segment's origin turned by the
 * exponential of its rotation vector in the origin's own frame,
 * `origin * exp(v)`. A paired point may supply the same segment reader
 * when both curves have identical interior cuts.
 */
export function prepareReadPreparedRotation(
  curve: IAutoMovieMotionHumanPreparedCurve,
  find: (t: number) => number = prepareFindPreparedSegment(curve),
): (t: number) => IAutoMovieQuaternion {
  const { times, degree, coefficients, origins }: IAutoMovieMotionHumanPreparedCurve =
    curve;
  const start: number = times[0]!;
  const end: number = times[times.length - 1]!;
  const terms: number = degree + 1;
  const stride: number = 3 * terms;

  function applyExp(
    segment: number,
    vx: number,
    vy: number,
    vz: number,
  ): IAutoMovieQuaternion {
    const oBase: number = 4 * segment;
    const ox: number = origins![oBase]!;
    const oy: number = origins![oBase + 1]!;
    const oz: number = origins![oBase + 2]!;
    const ow: number = origins![oBase + 3]!;
    if (
      Object.is(vx, 0) &&
      Object.is(vy, 0) &&
      Object.is(vz, 0) &&
      ow >= 0
    )
      return { x: ox + 0, y: oy + 0, z: oz + 0, w: ow + 0 };
    const largest: number = Math.max(Math.abs(vx), Math.abs(vy), Math.abs(vz));
    const angle: number =
      largest > 0 && (largest < 2 ** -511 || largest > 2 ** 511)
        ? Math.hypot(vx, vy, vz)
        : Math.sqrt(vx * vx + vy * vy + vz * vz);
    const half: number = angle / 2;
    const scale: number = angle > 1e-12 ? Math.sin(half) / angle : 0.5;
    const ex: number = vx * scale;
    const ey: number = vy * scale;
    const ez: number = vz * scale;
    const ew: number = Math.cos(half);
    return {
      x: ow * ex + ox * ew + oy * ez - oz * ey,
      y: ow * ey - ox * ez + oy * ew + oz * ex,
      z: ow * ez + ox * ey - oy * ex + oz * ew,
      w: ow * ew - ox * ex - oy * ey - oz * ez,
    };
  }

  if (degree === 0)
    return (t: number): IAutoMovieQuaternion => {
    const segment: number = find(t);
    const base: number = segment * 3;
    return applyExp(
      segment,
      coefficients[base]!,
      coefficients[base + 1]!,
      coefficients[base + 2]!,
    );
  };
  if (degree === 1)
    return (t: number): IAutoMovieQuaternion => {
    const segment: number = find(t);
    const local: number = Math.min(Math.max(t, start), end) - times[segment]!;
    const b0: number = segment * stride;
    const b1: number = b0 + 2;
    const b2: number = b0 + 4;
    return applyExp(
      segment,
      coefficients[b0 + 1]! * local + coefficients[b0]!,
      coefficients[b1 + 1]! * local + coefficients[b1]!,
      coefficients[b2 + 1]! * local + coefficients[b2]!,
    );
  };
  if (degree === 3)
    return (t: number): IAutoMovieQuaternion => {
    const segment: number = find(t);
    const local: number = Math.min(Math.max(t, start), end) - times[segment]!;
    const b0: number = segment * stride;
    const b1: number = b0 + 4;
    const b2: number = b0 + 8;
    return applyExp(
        segment,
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
      );
  };
  return (t: number): IAutoMovieQuaternion => {
    const segment: number = find(t);
    const local: number = Math.min(Math.max(t, start), end) - times[segment]!;
    const b0: number = segment * stride;
    const b1: number = b0 + terms;
    const b2: number = b1 + terms;
    let vx: number = coefficients[b0 + degree]!;
    let vy: number = coefficients[b1 + degree]!;
    let vz: number = coefficients[b2 + degree]!;
    for (let power: number = degree - 1; power >= 0; --power) {
      vx = vx * local + coefficients[b0 + power]!;
      vy = vy * local + coefficients[b1 + power]!;
      vz = vz * local + coefficients[b2 + power]!;
    }
    return applyExp(segment, vx, vy, vz);
  };
}
