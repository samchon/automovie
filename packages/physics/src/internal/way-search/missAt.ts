import type { IWaySearch } from "./IWaySearch";
import { readWayPair } from "./readWayPair";

/** List the pairs that miss their gap at the pose that was placed last. */
export function missAt(
  search: IWaySearch,
  second: number,
): readonly { readonly index: number; readonly missing: number }[] {
  return search.pairs.flatMap(({ after, until }, index) => {
    if (second <= after || second > until) return [];
    const missing: number = -readWayPair(search, index, 0).near;
    return missing > search.slack ? [{ index, missing }] : [];
  });
}
