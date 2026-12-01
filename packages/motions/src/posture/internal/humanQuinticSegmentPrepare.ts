import type { IHumanQuinticSegmentBoundary } from "./IHumanQuinticSegmentBoundary";
import type { IHumanQuinticSegmentSegment } from "./IHumanQuinticSegmentSegment";

/*
 * The quintic between two boundary states.
 * Parameter start: The state at the segment's start.
 * Parameter end: The state at its end, with the start's coordinates.
 * Parameter duration: The segment's duration, seconds, positive.
 * Returns: The segment's coefficients.
 */
export function humanQuinticSegmentPrepare(
  start: IHumanQuinticSegmentBoundary,
  end: IHumanQuinticSegmentBoundary,
  duration: number,
): IHumanQuinticSegmentSegment {
  const T: number = duration;
  const T2: number = T * T;
  return {
    duration,
    coefficients: start.position.map((p0: number, c: number): number[] => {
      const v0: number = start.velocity[c]! * T;
      const v1: number = end.velocity[c]! * T;
      const a0: number = start.acceleration[c]! * T2;
      const a1: number = end.acceleration[c]! * T2;
      const delta: number = end.position[c]! - p0;
      return [
        p0,
        v0,
        0.5 * a0,
        10 * delta - 6 * v0 - 4 * v1 - 1.5 * a0 + 0.5 * a1,
        -15 * delta + 8 * v0 + 7 * v1 + 1.5 * a0 - a1,
        6 * delta - 3 * v0 - 3 * v1 - 0.5 * a0 + 0.5 * a1,
      ];
    }),
  };
}
