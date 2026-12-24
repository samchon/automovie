import type { IWayMiss } from "./IWayMiss";
import type { IWaySearch } from "./IWaySearch";
import { askedBeyond } from "./askedBeyond";
import { countsAt } from "./countsAt";
import { readWayPair } from "./readWayPair";

/** Find the pair that misses most at the pose that was placed last, or `null` when all keep what is asked. */
export function missAt(search: IWaySearch, share: number): IWayMiss | null {
  let worst: IWayMiss | null = null;
  for (const [index, pair] of search.pairs.entries()) {
    if (!countsAt(search, pair, share)) continue;
    const asked: number = askedBeyond(search, pair, share);
    const near: number = readWayPair(search, pair, asked).near;
    if (
      near - asked >= -pair.rounding ||
      (worst !== null &&
      -near <= worst.missing)
    )
      continue;
    worst = { index, share, missing: Math.max(-near, 0) };
  }
  return worst;
}
