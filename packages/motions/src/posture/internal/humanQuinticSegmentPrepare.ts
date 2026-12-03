import type { IHumanQuinticSegmentBoundary } from "./IHumanQuinticSegmentBoundary";
import type { IHumanQuinticSegmentSegment } from "./IHumanQuinticSegmentSegment";

/*
 * The quintic between two boundary states.
 * Parameter from: The state at the segment's start.
 * Parameter to: The state at its end, with the start's coordinates.
 * Parameter end: The segment's end on its local clock, positive seconds.
 * Returns: The segment's coefficients.
 */
export function humanQuinticSegmentPrepare(
  from: IHumanQuinticSegmentBoundary,
  to: IHumanQuinticSegmentBoundary,
  end: number,
): IHumanQuinticSegmentSegment {
  const T: number = end;
  const T2: number = T * T;
  return {
    end,
    coefficients: from.position.map((p0: number, c: number): number[] => {
      const v0: number = from.velocity[c]! * T;
      const v1: number = to.velocity[c]! * T;
      const a0: number = from.acceleration[c]! * T2;
      const a1: number = to.acceleration[c]! * T2;
      const delta: number = to.position[c]! - p0;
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
