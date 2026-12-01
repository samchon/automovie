import type { IHumanQuinticSegmentSegment } from "./IHumanQuinticSegmentSegment";
import type { IHumanQuinticSegmentState } from "./IHumanQuinticSegmentState";
import { humanQuinticSegmentShare } from "./humanQuinticSegmentShare";

/*
 * The position and its first three derivatives at an instant: the
 * derivatives of `Σ b_i τ^i` by τ, divided by T once for each order.
 * Parameter segment: The segment.
 * Parameter seconds: The instant from the segment's start, held within [0, T].
 * Returns: The state there.
 */
export function humanQuinticSegmentState(segment: IHumanQuinticSegmentSegment, seconds: number): IHumanQuinticSegmentState {
  const u: number = humanQuinticSegmentShare(segment, seconds);
  const T: number = segment.duration;
  const out: IHumanQuinticSegmentState = {
    position: [],
    velocity: [],
    acceleration: [],
    jerk: [],
  };
  for (const b of segment.coefficients) {
    out.position.push(
      b[0]! +
        u * (b[1]! + u * (b[2]! + u * (b[3]! + u * (b[4]! + u * b[5]!)))),
    );
    out.velocity.push(
      (b[1]! + u * (2 * b[2]! + u * (3 * b[3]! + u * (4 * b[4]! + u * 5 * b[5]!)))) /
        T,
    );
    out.acceleration.push(
      (2 * b[2]! + u * (6 * b[3]! + u * (12 * b[4]! + u * 20 * b[5]!))) /
        (T * T),
    );
    out.jerk.push(
      (6 * b[3]! + u * (24 * b[4]! + u * 60 * b[5]!)) / (T * T * T),
    );
  }
  return out;
}
