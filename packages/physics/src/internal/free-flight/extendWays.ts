import type { IFlightWay } from "./IFlightWay";
import { STATE } from "./STATE";
import { fallFreely } from "./fallFreely";
import { prepareFlightEvents } from "./prepareFlightEvents";
import { pushBody } from "./pushBody";
import { readWays } from "./readWays";

/**
 * Follow a body that meets nothing on from where its movements end.
 *
 * @param ways Movements behind each other, one at least.
 * @returns `ways` itself where they reach the end.
 */
export function extendWays(
  given: Parameters<typeof fallFreely>[0],
  ways: readonly IFlightWay[],
  end: number,
): readonly IFlightWay[] {
  const from: number = ways[ways.length - 1]!.end;
  if (from >= end) return ways;
  const state: Float64Array = new Float64Array(STATE);
  readWays(ways, from, state);
  // The pushes at the last second of a movement belong to what follows it.
  const events = prepareFlightEvents(given.outside);
  const start = pushBody(given, state, from, events?.pushes(from));
  return [...ways, ...fallFreely(given, start, from, end, events)];
}
