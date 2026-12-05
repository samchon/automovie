import type { IHumanQuinticSegmentSegment } from "./IHumanQuinticSegmentSegment";
import { readHumanQuinticPositions } from "./readHumanQuinticPositions";

/** Clamp time to the segment before evaluating position alone. */
export function prepareHumanQuinticSegmentPosition(
  segment: IHumanQuinticSegmentSegment,
): (t: number) => number[] {
  const end: number = segment.end;
  const coefficients: IHumanQuinticSegmentSegment["coefficients"] =
    segment.coefficients;
  return (t: number): number[] => {
    const u: number = Math.min(1, Math.max(0, t / end));
    return readHumanQuinticPositions(coefficients, u);
  };
}
