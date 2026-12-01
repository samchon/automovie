import type { IHumanQuinticSegmentSegment } from "./IHumanQuinticSegmentSegment";
import type { IHumanQuinticSegmentState } from "./IHumanQuinticSegmentState";
import { prepareHumanQuinticSegmentShare } from "./humanQuinticSegmentShare";

/*
 * The position and its first three derivatives at a second: the
 * derivatives of `Σ b_i τ^i` by τ, divided by T once for each order.
 * Parameter segment: The segment.
 * Returns: The reader of the state from the second since the segment's start,
 * held within [0, T].
 */
export function prepareHumanQuinticSegmentState(
  segment: IHumanQuinticSegmentSegment,
): (t: number) => IHumanQuinticSegmentState {
  const share = prepareHumanQuinticSegmentShare(segment);
  const coefficients: IHumanQuinticSegmentSegment["coefficients"] =
    segment.coefficients;
  const T: number = segment.duration;
  const T2: number = T * T;
  const T3: number = T * T * T;
  return (t: number): IHumanQuinticSegmentState => {
    const u: number = share(t);
    return {
      position: coefficients.map(
        (b): number =>
          b[0]! +
          u * (b[1]! + u * (b[2]! + u * (b[3]! + u * (b[4]! + u * b[5]!)))),
      ),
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
