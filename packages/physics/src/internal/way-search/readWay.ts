import type { IWayKey } from "./IWayKey";
import type { IWayMiss } from "./IWayMiss";
import type { IWaySearch } from "./IWaySearch";
import { missAt } from "./missAt";
import { readDeparture } from "./readDeparture";

/** Read what a way misses at every second, or `null` when it has no pose at one of them. */
export function readWay(
  search: IWaySearch,
  keys: readonly IWayKey[],
  declaredByAt?: readonly (readonly IWayMiss[])[],
): readonly IWayMiss[] | null {
  const misses: IWayMiss[] = [];
  const stride: number = search.places.length;
  const freedomCount: number = keys[0]?.departures.length ?? 0;
  const departure: Float64Array = new Float64Array(freedomCount);
  let spanEnd: number = 1;
  for (let at: number = 0; at < search.seconds.length; ++at) {
    const second: number = search.seconds[at]!;
    while (spanEnd + 1 < keys.length && keys[spanEnd]!.second < second) ++spanEnd;
    readDeparture(keys, second, departure, spanEnd);
    let zero: boolean = true;
    for (let k: number = 0; k < freedomCount; ++k) {
      if (departure[k] !== 0) {
        zero = false;
        break;
      }
    }
    if (zero && declaredByAt !== undefined) {
      const cached: readonly IWayMiss[] | undefined = declaredByAt[at];
      if (cached !== undefined) {
        for (let i: number = 0; i < cached.length; ++i) misses.push(cached[i]!);
        continue;
      }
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
