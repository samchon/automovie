import type { ISweptBoundedItem } from "./ISweptBoundedItem";
import type { ISweptProjectedItem } from "./ISweptProjectedItem";
import { projectBoundedAxis } from "./projectBoundedAxis";

/**
 * Visit all potentially overlapping pairs between two disjoint collections via
 * conservative optimal-axis merge-sweep once `left.length * right.length`
 * exceeds the direct-loop threshold.
 *
 * Each potentially overlapping pair is visited once in deterministic order
 * independent of input declaration order. When `separated` is `true`, the inner
 * frontier check breaks after `onPair` returns. Return `false` from `onPair` to
 * stop the entire sweep immediately.
 */
export function sweepBipartiteBoundedPairs<T extends ISweptBoundedItem>(
  left: readonly T[],
  right: readonly T[],
  onPair: (a: T, b: T, separated: boolean) => boolean,
): void {
  if (left.length === 0 || right.length === 0) return;
  if (left.length * right.length <= BIPARTITE_SWEEP_THRESHOLD) {
    for (let i: number = 0; i < left.length; ++i)
      for (let j: number = 0; j < right.length; ++j)
        if (!onPair(left[i]!, right[j]!, false)) return;
    return;
  }
  const projected = projectBoundedAxis(left, right);
  const sortedLeft: ISweptProjectedItem<T>[] = projected.first;
  const sortedRight: ISweptProjectedItem<T>[] = projected.second!;
  let i: number = 0;
  let j: number = 0;
  while (i < sortedLeft.length && j < sortedRight.length) {
    const l: ISweptProjectedItem<T> = sortedLeft[i]!;
    const r: ISweptProjectedItem<T> = sortedRight[j]!;
    if (l.low <= r.low) {
      for (let k: number = j; k < sortedRight.length; ++k) {
        const cand: ISweptProjectedItem<T> = sortedRight[k]!;
        const separated: boolean = cand.low > l.high;
        if (!onPair(l.item, cand.item, separated)) return;
        if (separated) break;
      }
      ++i;
    } else {
      for (let k: number = i; k < sortedLeft.length; ++k) {
        const cand: ISweptProjectedItem<T> = sortedLeft[k]!;
        const separated: boolean = cand.low > r.high;
        if (!onPair(cand.item, r.item, separated)) return;
        if (separated) break;
      }
      ++j;
    }
  }
}

/**
 * Number of pairs up to which all are handed on without sorting the bounds first. A guess of
 * where sorting begins to pay. It changes the work and never which pairs that meet are handed on.
 */
const BIPARTITE_SWEEP_THRESHOLD: number = 16;
