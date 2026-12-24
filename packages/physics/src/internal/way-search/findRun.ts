import type { IWayMiss } from "./IWayMiss";
import type { IWayRun } from "./IWayRun";
import type { IWaySearch } from "./IWaySearch";

/**
 * Find the deepest miss that a way can leave and come back from.
 *
 * At both ends the way stays the declared one, so a pair that is too near up to an end is
 * passed over.
 */
export function findRun(
  { seconds }: IWaySearch,
  misses: readonly IWayMiss[],
): IWayRun | null {
  let best: IWayRun | null = null;
  for (const deepest of misses) {
    if (best !== null && deepest.missing <= best.deepest.missing) continue;
    const missed: ReadonlySet<number> = new Set(
      misses.filter(({ index }) => index === deepest.index).map(({ at }) => at),
    );
    let [from, to]: [number, number] = [deepest.at - 1, deepest.at + 1];
    while (missed.has(from)) --from;
    while (missed.has(to)) ++to;
    if (from >= 0 && to < seconds.length) best = { deepest, from, to };
  }
  return best;
}
