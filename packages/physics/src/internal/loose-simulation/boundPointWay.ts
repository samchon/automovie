import { upperHypot3 } from "../clearance/upperHypot3";
import { upperProduct } from "../clearance/upperProduct";
import { upperSum } from "../clearance/upperSum";
import { SPARE } from "../free-flight/SPARE";
import type { ILooseState } from "./ILooseState";

/**
 * Bound how fast a point goes on the cubic between two states, and how fast that changes.
 *
 * The speed of a cubic lies within the triangle of its three control speeds, and its rate goes evenly from one end to the
 * other.
 *
 * @param length Seconds between both states, above 0.
 * @returns Metres per second and per second squared, rounded up.
 */
export function boundPointWay(
  from: Pick<ILooseState, "places" | "speeds">,
  to: Pick<ILooseState, "places" | "speeds">,
  point: number,
  length: number,
): { readonly speed: number; readonly acceleration: number } {
  const middle: number[] = [];
  const first: number[] = [];
  const last: number[] = [];
  let sizes: number = 0;
  for (let at: number = 3 * point; at < 3 * point + 3; ++at) {
    const even: number = (to.places[at]! - from.places[at]!) / length;
    const begin: number = from.speeds[at]!;
    const end: number = to.speeds[at]!;
    middle.push(3 * even - begin - end);
    first.push((6 * even - 4 * begin - 2 * end) / length);
    last.push((2 * begin + 4 * end - 6 * even) / length);
    sizes += (Math.abs(to.places[at]!) + Math.abs(from.places[at]!)) / length + Math.abs(begin) + Math.abs(end);
  }
  const spare: number = upperProduct(6 * SPARE, sizes);
  return {
    speed: upperSum(
      Math.max(
        upperHypot3(from.speeds[3 * point]!, from.speeds[3 * point + 1]!, from.speeds[3 * point + 2]!),
        upperHypot3(to.speeds[3 * point]!, to.speeds[3 * point + 1]!, to.speeds[3 * point + 2]!),
        upperHypot3(middle[0]!, middle[1]!, middle[2]!),
      ),
      spare,
    ),
    acceleration: upperSum(
      Math.max(upperHypot3(first[0]!, first[1]!, first[2]!), upperHypot3(last[0]!, last[1]!, last[2]!)),
      spare / length,
    ),
  };
}
