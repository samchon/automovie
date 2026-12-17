import { AutoMovieCoreMotionSampling } from "@automovie/core";
import type { IAutoMovieMotionHumanPreparedCurve } from "@automovie/interface";

import { prepareStopSpan } from "./prepare-read-prepared-scalar/prepareStopSpan";
import { prepareFindPreparedSegment } from "./prepareFindPreparedSegment";
import { prepareReadPreparedComponent } from "./prepareReadPreparedComponent";

/**
 * A width-1 curve's value at a second, its end values held outside its keys.
 */
export function prepareReadPreparedScalar(
  curve: IAutoMovieMotionHumanPreparedCurve,
): (t: number) => number {
  const { stops } = curve;
  if (stops !== undefined) {
    const held: number = stops[0];
    // Bind each stop once. A held prefix needs no clock until the first
    // different value, and then all its spans can share one reader.
    const count: number = stops.length;
    let i: number = 1;
    let to: number = stops[1];
    while (Object.is(to, held)) {
      if (++i >= count) return (): number => held;
      to = stops[i]!;
    }
    const times: readonly number[] = curve.times;
    const { share } = AutoMovieCoreMotionSampling.prepareMinimumJerk();
    const first: (t: number) => number = prepareStopSpan(
      times[i - 1]!,
      times[i]!,
      held,
      to,
      share,
    );
    if (count === 2) return first;
    const spans: ((t: number) => number)[] = new Array(count - 1);
    if (i > 1) spans.fill((): number => held, 0, i - 1);
    spans[i - 1] = first;
    for (++i; i < count; ++i) {
      const from: number = to;
      to = stops[i]!;
      spans[i - 1] = prepareStopSpan(times[i - 1]!, times[i]!, from, to, share);
    }
    const segment: (t: number) => number = prepareFindPreparedSegment({
      times,
    });
    return (t: number): number => spans[segment(t)]!(t);
  }
  const segment: (t: number) => number = prepareFindPreparedSegment(curve);
  const value: (segment: number, t: number) => number =
    prepareReadPreparedComponent(curve, 0);
  return (t: number): number => value(segment(t), t);
}
