import type { IAutoMovieMotionHumanPreparedCurve } from "@automovie/interface";

import { prepareRangeHumanSegment } from "../action-preparation/prepareRangeHumanSegment";

/**
 * How far a curve can travel between two seconds, never less than it does: each
 * segment's Bernstein range there, its values' ranges combined as a vector's. A
 * rotation curve travels in radians, since two rotation vectors of one origin
 * lie no farther apart in angle than in length.
 */
export function prepareTravelHumanCurve(
  curve: IAutoMovieMotionHumanPreparedCurve,
): (start: number, end: number) => number {
  const values: number = curve.width === 4 ? 3 : curve.width;
  const segments: readonly ISegment[] = curve.times.slice(0, -1).map(
    (time: number, s: number): ISegment => ({
      start: time,
      end: curve.times[s + 1]!,
      ranges: Array.from(
        { length: values },
        (_unused: unknown, v: number): ISegment["ranges"][number] =>
          prepareRangeHumanSegment(curve, s, v),
      ),
    }),
  );
  return (start: number, end: number): number => {
    let travel: number = 0;
    for (const segment of segments) {
      const first: number = Math.max(start, segment.start);
      const last: number = Math.min(end, segment.end);
      if (last <= first) continue;
      let squared: number = 0;
      for (const range of segment.ranges) squared += range(first, last) ** 2;
      travel += Math.sqrt(squared);
    }
    return travel;
  };
}

/**
 * A curve's segment.
 */
interface ISegment {
  /** Its first second. */
  start: number;

  /** Its last. */
  end: number;

  /** Each value's range between two seconds of it. */
  ranges: readonly ((start: number, end: number) => number)[];
}
