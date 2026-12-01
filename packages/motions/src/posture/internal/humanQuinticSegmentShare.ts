import type { IHumanQuinticSegmentSegment } from "./IHumanQuinticSegmentSegment";

/*
 * The normalised time τ of an instant, held within [0, 1].
 */
export function humanQuinticSegmentShare(segment: IHumanQuinticSegmentSegment, seconds: number): number {
  return Math.min(1, Math.max(0, seconds / segment.duration));
}
