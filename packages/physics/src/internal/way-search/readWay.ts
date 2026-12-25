import type { IWayKey } from "./IWayKey";
import type { IWayMiss } from "./IWayMiss";
import type { IWaySearch } from "./IWaySearch";
import { missAt } from "./missAt";
import { readDeparture } from "./readDeparture";

/** Read what a way misses at every second, or `null` when it has no pose at one of them. */
export function readWay(
  search: IWaySearch,
  keys: readonly IWayKey[],
): readonly IWayMiss[] | null {
  const misses: IWayMiss[] = [];
  for (const [at, second] of search.seconds.entries()) {
    if (!search.props.pose(second, readDeparture(keys, second), search.places))
      return null;
    for (const one of missAt(search, second)) misses.push({ ...one, at });
  }
  return misses;
}
