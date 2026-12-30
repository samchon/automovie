import type { IFlightCase } from "./IFlightCase";
import type { IFlightWay } from "./IFlightWay";
import { STATE } from "./STATE";
import { prepareFlightEvents } from "./prepareFlightEvents";
import { pushBody } from "./pushBody";
import { stepFreely } from "./stepFreely";

/**
 * Follow a body that meets nothing.
 *
 * @param state About the centre of mass at the begin.
 * @param events Jumps to follow, or `null` when the caller already split
 *   the interval and applied the impulses at its start.
 * @returns Movements behind each other, without a gap.
 */
export function fallFreely(
  given: Pick<IFlightCase, "body" | "mass" | "gravity" | "outside" | "sway">,
  state: Float64Array,
  start: number,
  end: number,
  events: ReturnType<typeof prepareFlightEvents> = prepareFlightEvents(given.outside),
): readonly IFlightWay[] {
  const ways: IFlightWay[] = [];
  let [now, own]: [number, Float64Array] = [start, state];
  do {
    const way: IFlightWay = stepFreely(given, own, now, events?.until(now, end) ?? end);
    ways.push(way);
    const next: Float64Array = new Float64Array(STATE);
    now = way.end;
    way.read(now, next);
    own = now < end && events ? pushBody(given, next, now, events.pushes(now)) : next;
  } while (now < end);
  return ways;
}
