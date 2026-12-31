import { upperProduct } from "../clearance/upperProduct";
import { upperSum } from "../clearance/upperSum";
import type { IFlightWay } from "../free-flight/IFlightWay";

/**
 * Bound how far any place of a rigid body goes along its flights.
 *
 * @param ways Movements of its centre of mass behind each other, in which its shape stands.
 * @param reach Metres from that centre to its farthest place.
 * @param error Greatest possible distance from the computed surface over this frame, metres.
 * @returns Metres, rounded up. Infinity where a movement has no bound.
 */
export function boundFlown(ways: readonly IFlightWay[], reach: number, error: number = 0): number {
  let sum: number = error;
  for (const { start, end, knots, pace } of ways) {
    if (!pace) return Infinity;
    const marks: readonly number[] = [start, ...knots, end];
    for (let k: number = 1; k < marks.length; ++k) {
      const { speed, turning } = pace(marks[k - 1]!, marks[k]!);
      sum = upperSum(
        sum,
        upperProduct(upperSum(marks[k]!, -marks[k - 1]!), upperSum(speed, upperProduct(turning, reach))),
      );
    }
  }
  return sum;
}
