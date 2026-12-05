import {
  AutoMovieEngineEnvelope,
  AutoMovieEngineMotionSampling,
} from "@automovie/engine";
import type { IAutoMovieMotionHumanPreparedCurve } from "@automovie/interface";

import { prepareFindPreparedSegment } from "./prepareFindPreparedSegment";
import { prepareReadPreparedComponent } from "./prepareReadPreparedComponent";

/**
 * A width-1 curve's value at a second, its end values held outside its keys.
 */
export function prepareReadPreparedScalar(
  curve: IAutoMovieMotionHumanPreparedCurve,
): (t: number) => number {
  const { times, stops } = curve;
  if (stops !== undefined) {
    const { share } = AutoMovieEngineMotionSampling.prepareMinimumJerk();
    const readSpan = (end: number, i: number): ((t: number) => number) =>
      prepareStopSpan(times[i]!, end, stops[i]!, stops[i + 1]!, share);
    if (stops.length === 2) return readSpan(times[1]!, 0);
    const spans: readonly ((t: number) => number)[] = times.slice(1).map(
      readSpan,
    );
    const segment: (t: number) => number = prepareFindPreparedSegment(curve);
    return (t: number): number => spans[segment(t)]!(t);
  }
  const segment: (t: number) => number = prepareFindPreparedSegment(curve);
  const value: (segment: number, t: number) => number =
    prepareReadPreparedComponent(curve, 0);
  return (t: number): number => value(segment(t), t);
}

function prepareStopSpan(
  start: number,
  end: number,
  from: number,
  to: number,
  share: (u: number) => number,
): (t: number) => number {
  if (Object.is(from, to)) return (): number => from;
  const duration: number = end - start;
  const middle: number = prepareBoundedLerp(from, to)(0.5);
  const opening: (u: number) => number = prepareBoundedLerp(from, middle);
  const closing: (u: number) => number = prepareBoundedLerp(to, middle);
  return (t: number): number => {
    if (t <= start) return from;
    if (t >= end) return to;
    // Read the same quintic from the nearer stop. Both halves meet at one
    // rounded midpoint and retain the small remaining travel near each stop.
    const elapsed: number = t - start;
    const remaining: number = end - t;
    const firstHalf: boolean = elapsed <= remaining;
    const interpolate: (u: number) => number = firstHalf ? opening : closing;
    const u: number = Math.min(
      0.5,
      (firstHalf ? elapsed : remaining) / duration,
    );
    return interpolate(2 * share(u));
  };
}

function prepareBoundedLerp(from: number, to: number): (weight: number) => number {
  // P0811R3 uses a weighted sum across zero and limits the same-sign
  // difference form toward its terminal value.
  // https://www.open-std.org/jtc1/sc22/wg21/docs/papers/2019/p0811r3.html
  if ((from < 0) !== (to < 0))
    return AutoMovieEngineEnvelope.prepareLerp(from, to);
  const distance: number = to - from;
  const limit = from <= to ? Math.min : Math.max;
  return (weight: number): number => limit(to, from + distance * weight);
}
