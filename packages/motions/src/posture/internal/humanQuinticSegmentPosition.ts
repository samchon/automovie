import type { IHumanQuinticSegmentSegment } from "./IHumanQuinticSegmentSegment";
import { prepareHumanQuinticSegmentShare } from "./humanQuinticSegmentShare";

/*
 * The position at a second, by Horner's rule.
 * Parameter segment: The segment.
 * Returns: The reader of each coordinate's position from the second since the
 * segment's start, held within [0, T].
 */
export function prepareHumanQuinticSegmentPosition(
  segment: IHumanQuinticSegmentSegment,
): (t: number) => number[] {
  const share = prepareHumanQuinticSegmentShare(segment);
  const coefficients: IHumanQuinticSegmentSegment["coefficients"] =
    segment.coefficients;
  return (t: number): number[] => {
    const u: number = share(t);
    return coefficients.map(
      (b: readonly number[]): number =>
        b[0]! + u * (b[1]! + u * (b[2]! + u * (b[3]! + u * (b[4]! + u * b[5]!)))),
    );
  };
}
