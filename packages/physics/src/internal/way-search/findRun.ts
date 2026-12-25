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
  const byIndex: Map<number, Set<number>> = new Map();
  for (let i: number = 0; i < misses.length; ++i) {
    const { index, at } = misses[i]!;
    let set: Set<number> | undefined = byIndex.get(index);
    if (set === undefined) {
      set = new Set();
      byIndex.set(index, set);
    }
    set.add(at);
  }
  const boundsByIndex: Map<number, Map<number, readonly [number, number]>> = new Map();
  let best: IWayRun | null = null;
  for (let i: number = 0; i < misses.length; ++i) {
    const deepest: IWayMiss = misses[i]!;
    if (best !== null && deepest.missing <= best.deepest.missing) continue;
    let bounds: Map<number, readonly [number, number]> | undefined =
      boundsByIndex.get(deepest.index);
    if (bounds === undefined) {
      bounds = new Map();
      boundsByIndex.set(deepest.index, bounds);
    }
    let span: readonly [number, number] | undefined = bounds.get(deepest.at);
    if (span === undefined) {
      const missed: ReadonlySet<number> = byIndex.get(deepest.index)!;
      let from: number = deepest.at - 1;
      let to: number = deepest.at + 1;
      while (missed.has(from)) --from;
      while (missed.has(to)) ++to;
      span = [from, to];
      for (let k: number = from + 1; k < to; ++k) bounds.set(k, span);
    }
    const [from, to] = span;
    if (from >= 0 && to < seconds.length) best = { deepest, from, to };
  }
  return best;
}
