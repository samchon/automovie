import type { IHumanQuinticSegmentSegment } from "./IHumanQuinticSegmentSegment";
import { humanQuinticSegmentShare } from "./humanQuinticSegmentShare";

/*
 * The position at an instant, by Horner's rule.
 * Parameter segment: The segment.
 * Parameter seconds: The instant from the segment's start, held within [0, T].
 * Returns: Each coordinate's position.
 */
export function humanQuinticSegmentPosition(segment: IHumanQuinticSegmentSegment, seconds: number): number[] {
  const u: number = humanQuinticSegmentShare(segment, seconds);
  return segment.coefficients.map(
    (b: readonly number[]): number =>
      b[0]! + u * (b[1]! + u * (b[2]! + u * (b[3]! + u * (b[4]! + u * b[5]!)))),
  );
}
