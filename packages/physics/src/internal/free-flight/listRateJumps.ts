import type { IFlightBody } from "./IFlightBody";
import type { IFlightWay } from "./IFlightWay";

/**
 * List the rising seconds behind the begin of a movement, up to its end, at which the rates of the root may jump.
 *
 * They are the knots of the movement, and the first and the last entry of a shape that changes.
 */
export function listRateJumps(
  { seconds = [] }: IFlightBody,
  { start, end, knots }: IFlightWay,
): readonly number[] {
  return [...new Set([...knots, ...seconds.slice(0, 1), ...seconds.slice(-1)])]
    .filter((second) => second > start && second <= end)
    .sort((a, b) => a - b);
}
