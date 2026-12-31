import type { IWayKey } from "./IWayKey";
import type { IWayMiss } from "./IWayMiss";
import type { IWaySearch } from "./IWaySearch";
import type { IWaySide } from "./IWaySide";
import { missAt } from "./missAt";
import { placeDeclared } from "./placeDeclared";
import { readDeparture } from "./readDeparture";

/**
 * Read what a way misses at every second.
 *
 * @param declaredByAt What the declared way misses at each second, taken where the way does not leave it.
 * @param side Departures that were read before, taken where the way has the same ones at their second.
 * @param limit Metres. A way that misses so much anywhere is given up there.
 * @returns `null` when it has no pose at one of the seconds, or was given up.
 */
export function readWay(
  search: IWaySearch,
  keys: readonly IWayKey[],
  declaredByAt?: readonly (readonly IWayMiss[])[],
  side?: IWaySide,
  limit: number = Infinity,
): readonly IWayMiss[] | null {
  const misses: IWayMiss[] = [];
  const freedomCount: number = keys[0]?.departures.length ?? 0;
  const departure: Float64Array = new Float64Array(freedomCount);
  let spanEnd: number = 1;
  for (let at: number = 0; at < search.seconds.length; ++at) {
    const second: number = search.seconds[at]!;
    while (spanEnd + 1 < keys.length && keys[spanEnd]!.second < second) ++spanEnd;
    readDeparture(keys, second, departure, spanEnd);
    const zero: boolean = departure.every((value) => value === 0);
    let found: readonly IWayMiss[] | undefined;
    if (zero) found = declaredByAt?.[at];
    else if (side?.at === at && departure.every((value, k) => value === side.departures[k]))
      found = side.misses;
    if (found === undefined) {
      if (zero) placeDeclared(search, at);
      else {
        search.observer?.debit("operations");
        if (!search.props.pose(second, departure, search.places)) return null;
      }
      found = missAt(search, second).map((one) => ({ ...one, at }));
    }
    for (const one of found) {
      if (one.missing >= limit) return null;
      misses.push(one);
    }
  }
  return misses;
}
