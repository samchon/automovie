import type { IFlightCase } from "./IFlightCase";
import type { IFlightWay } from "./IFlightWay";
import type { IFlown } from "./IFlown";
import { STATE } from "./STATE";
import { measureApart } from "./measureApart";

/**
 * Tell how far two walks of one body from the same begin come apart.
 *
 * They are compared at the ends of the steps of the first one, as long as both last, and at the end of each.
 *
 * @returns A multiple of `distance` or `angle`. Infinity when only one of them is stopped, since they then tell
 *   different things.
 */
export function compareWalks(
  given: Pick<IFlightCase, "body" | "distance" | "angle">,
  first: Pick<IFlown, "ways" | "stopped">,
  second: Pick<IFlown, "ways" | "stopped">,
): number {
  if ((first.stopped === null) !== (second.stopped === null)) return Infinity;
  const [one, other]: [readonly IFlightWay[], readonly IFlightWay[]] = [first.ways, second.ways];
  if (one.length === 0 || other.length === 0) return one.length === other.length ? 0 : Infinity;
  const [a, b]: [Float64Array, Float64Array] = [new Float64Array(STATE), new Float64Array(STATE)];
  const [last, late]: [IFlightWay, IFlightWay] = [one[one.length - 1]!, other[other.length - 1]!];
  // Two stops at different seconds are as far apart as the places at which they happen.
  last.read(last.end, a);
  late.read(late.end, b);
  let most: number = measureApart(given, Math.min(last.end, late.end), a, b);
  let at: number = 0;
  for (const way of one) {
    if (way.end > late.end) break;
    while (other[at]!.end < way.end) ++at;
    way.read(way.end, a, "left");
    other[at]!.read(way.end, b, "left");
    most = Math.max(most, measureApart(given, way.end, a, b));
  }
  return most;
}
