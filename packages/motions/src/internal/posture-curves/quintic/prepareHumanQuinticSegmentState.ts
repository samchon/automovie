import type { IHumanQuinticSegmentSegment } from "./IHumanQuinticSegmentSegment";
import type { IHumanQuinticSegmentState } from "./IHumanQuinticSegmentState";
import { readHumanQuinticPositions } from "./readHumanQuinticPositions";

/** Read seconds-based derivatives from coefficients on a normalized clock. */
export function prepareHumanQuinticSegmentState(
  segment: IHumanQuinticSegmentSegment,
): (t: number) => IHumanQuinticSegmentState {
  const coefficients: IHumanQuinticSegmentSegment["coefficients"] =
    segment.coefficients;
  const T: number = segment.end;
  const T2: number = T * T;
  const T3: number = T * T * T;
  return (t: number): IHumanQuinticSegmentState => {
    const u: number = Math.min(1, Math.max(0, t / T));
    return {
      position: readHumanQuinticPositions(coefficients, u),
      velocity: coefficients.map(
        (b): number =>
          (b[1]! +
            u * (2 * b[2]! + u * (3 * b[3]! + u * (4 * b[4]! + u * 5 * b[5]!)))) /
          T,
      ),
      acceleration: coefficients.map(
        (b): number =>
          (2 * b[2]! + u * (6 * b[3]! + u * (12 * b[4]! + u * 20 * b[5]!))) / T2,
      ),
      jerk: coefficients.map(
        (b): number =>
          (6 * b[3]! + u * (24 * b[4]! + u * 60 * b[5]!)) / T3,
      ),
    };
  };
}
