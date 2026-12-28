import type { IMeetingInstant } from "./IMeetingInstant";
import type { IMotionSpan } from "./IMotionSpan";

/**
 * Pick the instant at which to place the scene for a pair that may meet between two others.
 *
 * It is the first one that halving the whole span would come to within that time. So all pairs
 * of a frame ask for the same few instants, and one placement of the scene serves them all.
 *
 * @param whole The span whose halves are taken.
 * @param open The part of it that is still open. Its ends are not picked.
 * @param first Second from which on the pair may meet.
 * @param last Second up to which it may.
 * @returns `null` where no number lies between.
 */
export function findMeetingInstant(
  whole: IMotionSpan,
  open: IMotionSpan,
  first: number,
  last: number,
): IMeetingInstant | null {
  let { from, to }: IMotionSpan = whole;
  for (let depth: number = 0; ; ++depth) {
    const seconds: number = (from + to) / 2;
    if (seconds <= from || seconds >= to) return null;
    if (seconds < first || seconds <= open.from) from = seconds;
    else if (seconds > last || seconds >= open.to) to = seconds;
    else
      return {
        seconds,
        from: Math.max(from, open.from),
        to: Math.min(to, open.to),
        depth,
      };
  }
}
