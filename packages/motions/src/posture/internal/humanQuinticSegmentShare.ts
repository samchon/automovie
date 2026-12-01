import type { IHumanQuinticSegmentSegment } from "./IHumanQuinticSegmentSegment";

/*
 * The normalised time τ of a second from the segment's start, held within
 * [0, 1].
 */
export function prepareHumanQuinticSegmentShare(
  segment: IHumanQuinticSegmentSegment,
): (t: number) => number {
  const duration: number = segment.duration;
  return (t: number): number => Math.min(1, Math.max(0, t / duration));
}
