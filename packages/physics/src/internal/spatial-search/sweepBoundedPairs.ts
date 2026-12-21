import type { ISweptBoundedItem } from "./ISweptBoundedItem";
import type { ISweptProjectedItem } from "./ISweptProjectedItem";
import { projectBoundedAxis } from "./projectBoundedAxis";

/**
 * Visit all potentially overlapping pairs in one collection via conservative
 * optimal-axis sweep-and-prune.
 *
 * Calls `onPair(a, b, separated)` in deterministic sorted order. When
 * `separated` is `true`, `b` lies past `a`'s conservative upper bound on the
 * sweep axis, so no later item can overlap `a` and the inner scan breaks after
 * `onPair` returns (allowing callers to account for the frontier check). Return
 * `false` from `onPair` to stop the entire sweep immediately (e.g. on budget
 * exhaustion).
 */
export function sweepBoundedPairs<T extends ISweptBoundedItem>(
  items: readonly T[],
  onPair: (a: T, b: T, separated: boolean) => boolean,
): void {
  if (items.length < 2) return;
  const swept: ISweptProjectedItem<T>[] = projectBoundedAxis(items).first;
  for (let i: number = 0; i < swept.length; ++i) {
    const aEntry: ISweptProjectedItem<T> = swept[i]!;
    const a: T = aEntry.item;
    const aHigh: number = aEntry.high;
    for (let j: number = i + 1; j < swept.length; ++j) {
      const bEntry: ISweptProjectedItem<T> = swept[j]!;
      const separated: boolean = bEntry.low > aHigh;
      if (!onPair(a, bEntry.item, separated)) return;
      if (separated) break;
    }
  }
}
