import type { IFlightCase } from "./IFlightCase";
import type { IFlightWay } from "./IFlightWay";
import { STATE } from "./STATE";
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
  let [now, own]: [number, Float64Array] = [start, state];
  do {
    const way: IFlightWay = stepFreely(given, own, now, end);
    ways.push(way);
    const next: Float64Array = new Float64Array(STATE);
    now = way.end;
    way.read(now, next);
    own = now < end ? pushBody(given, next, now) : next;
  } while (now < end);
  return ways;
}
