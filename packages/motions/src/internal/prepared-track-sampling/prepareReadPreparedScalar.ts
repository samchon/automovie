import { AutoMovieEngineMotionSampling } from "@automovie/engine";
import type { IAutoMovieMotionHumanPreparedCurve } from "@automovie/interface";

import { prepareFindPreparedSegment } from "./prepareFindPreparedSegment";
import { prepareReadPreparedComponent } from "./prepareReadPreparedComponent";
import { prepareStopSpan } from "./prepare-read-prepared-scalar/prepareStopSpan";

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
