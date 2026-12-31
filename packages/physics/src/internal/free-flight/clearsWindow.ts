import { upperHypot3 } from "../clearance/upperHypot3";
import { upperProduct } from "../clearance/upperProduct";
import { upperSum } from "../clearance/upperSum";
import type { IFlightCase } from "./IFlightCase";
import { boundSolidStep } from "./boundSolidStep";
import { readGap } from "./readGap";

/**
 * Exclude another touch or exit during an event. The centre of the ball stays within
 * `reach` of its stated position at `second`. Bound each other solid's travel too.
 * At a release there is no incident solid. A speed bound covers the left limit of each
 * knot. Start again on its right, always comparing with the same reference centre.
 */
export function clearsWindow(
  given: IFlightCase,
  state: Float64Array,
  second: number,
  from: number,
  to: number,
  reach: number,
  incident?: number,
  inside?: readonly number[],
): boolean {
  for (const solid of given.meets) {
    if (solid === incident) continue;
    if (!given.links || given.ball === null) return false;
    const { balls } = given.links;
    const at = 4 * (solid + 1);
    const radius = upperSum(balls[at + 3]!, upperHypot3(balls[at]!, balls[at + 1]!, balls[at + 2]!));
    const clear = (at: number, travel: number): boolean => {
      const gap = readGap(given, state, solid, at);
      const room = inside?.includes(solid) ? -(gap.upper ?? gap.gap) : gap.lower ?? gap.gap;
      return room < Infinity && room > upperSum(reach, travel);
    };
    let start = from;
    for (;;) {
      const { end, speed, knot } = boundSolidStep(given.solids[solid]!, start, to, radius);
      if (speed === Infinity || (end <= start && start < to)) return false;
      const at = second >= start && (second < end || (second === end && !knot)) ? second : start;
      const travel = upperProduct(speed, Math.max(upperSum(at, -start), upperSum(end, -at)));
      if (!clear(at, travel)) return false;
      if (end === to) {
        if (knot && !clear(to, 0)) return false;
        break;
      }
      start = end;
    }
  }
  return true;
}
