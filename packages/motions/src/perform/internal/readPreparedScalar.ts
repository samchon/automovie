import {
  AutoMovieEngineEnvelope,
  AutoMovieEngineMotionSampling,
} from "@automovie/engine";
import type { IAutoMovieMotionHumanPreparedCurve } from "@automovie/interface";

import { prepareFindPreparedSegment } from "./findPreparedSegment";
import { prepareReadPreparedComponent } from "./readPreparedComponent";

/*
 * A width-1 curve's value at a second, its end values held outside its keys.
 */
export function prepareReadPreparedScalar(
  curve: IAutoMovieMotionHumanPreparedCurve,
): (t: number) => number {
  if (curve.stops !== undefined) {
    const [from, to] = curve.stops;
    const start: number = curve.times[0]!;
    const end: number = curve.times[1]!;
    const duration: number = end - start;
    const { share } = AutoMovieEngineMotionSampling.prepareMinimumJerk();
    // P0811R3 uses a weighted sum across zero and limits the same-sign
    // difference form toward its terminal value. On [0, 1] this keeps the
    // interpolation in range even where rounding would cross the stop.
    // https://www.open-std.org/jtc1/sc22/wg21/docs/papers/2019/p0811r3.html
    let interpolate: (weight: number) => number;
    if ((from < 0) !== (to < 0))
      interpolate = AutoMovieEngineEnvelope.prepareLerp(from, to);
    else {
      const distance: number = to - from;
      const limit = from <= to ? Math.min : Math.max;
      interpolate = (weight: number): number =>
        limit(to, from + distance * weight);
    }
    return (t: number): number => {
      if (t <= start) return from;
      if (t >= end) return to;
      return interpolate(share((t - start) / duration));
    };
  }
  const segment: (t: number) => number = prepareFindPreparedSegment(curve);
  const value: (segment: number, t: number) => number =
    prepareReadPreparedComponent(curve, 0);
  return (t: number): number => value(segment(t), t);
}
