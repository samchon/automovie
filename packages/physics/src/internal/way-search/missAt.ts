import type { IWaySearch } from "./IWaySearch";
import { readWayPair } from "./readWayPair";

/** List the pairs that miss their gap at the pose that was placed last. */
export function missAt(
  search: IWaySearch,
  second: number,
): readonly { readonly index: number; readonly missing: number }[] {
  const { pairs, ordered } = search;
  let first: number = 0;
  if (ordered) {
    let end = pairs.length;
    while (first < end) {
      const middle = Math.floor((first + end) / 2);
      if (pairs[middle]!.until < second) first = middle + 1;
      else end = middle;
    }
  }
  const misses: { index: number; missing: number }[] = [];
  for (let index = first; index < pairs.length; ++index) {
    const pair = pairs[index]!;
    if (ordered && pair.until !== pairs[first]!.until) break;
    if (second <= pair.after || second > pair.until) continue;
    const missing: number = -readWayPair(search, index, 0).near;
    if (missing > search.slack) misses.push({ index, missing });
  }
  return misses;
}
