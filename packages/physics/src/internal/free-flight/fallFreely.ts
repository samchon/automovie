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
 * @returns Movements behind each other, without a gap.
 */
export function fallFreely(
  given: Pick<IFlightCase, "body" | "mass" | "gravity" | "outside" | "sway">,
  state: Float64Array,
  start: number,
  end: number,
): readonly IFlightWay[] {
  const ways: IFlightWay[] = [];
  const events = prepareFlightEvents(given.outside);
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
