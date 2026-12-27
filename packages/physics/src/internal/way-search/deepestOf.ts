import type { IWayMiss } from "./IWayMiss";

/** The miss that is deepest, the first of equal ones, or `null` without any. */
export function deepestOf(misses: readonly IWayMiss[]): IWayMiss | null {
  return misses.reduce<IWayMiss | null>(
    (deepest, one) =>
      deepest === null || one.missing > deepest.missing ? one : deepest,
    null,
  );
}
