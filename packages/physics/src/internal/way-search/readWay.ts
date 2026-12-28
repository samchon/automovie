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
  const stride: number = search.places.length;
  for (let at: number = 0; at < search.seconds.length; ++at) {
    const second: number = search.seconds[at]!;
    const departure: Float64Array = readDeparture(keys, second);
    let zero: boolean = true;
    for (let i: number = 0; i < departure.length; ++i)
      if (departure[i] !== 0) {
        zero = false;
        break;
      }
    if (zero && search.declaredPlaces.length >= (at + 1) * stride)
      search.places.set(
        search.declaredPlaces.subarray(at * stride, (at + 1) * stride),
      );
    else if (!search.props.pose(second, departure, search.places))
      return null;
    for (const one of missAt(search, second)) misses.push({ ...one, at });
  }
  return misses;
}
