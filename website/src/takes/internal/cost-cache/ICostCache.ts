import type { ICostCacheEntry } from "./ICostCacheEntry";

/**
 * Recently used values under a total cost and an entry count, evicting the
 * least recently used first.
 *
 * `entries` iterates from the least to the most recently used: a write
 * appends, and a read moves its entry to the end.
 */
export interface ICostCache<Value> {
  /** The retained entries, least recently used first. */
  entries: Map<string, ICostCacheEntry<Value>>;

  /** The total cost of the retained entries. */
  cost: number;

  /** The most total cost it retains; a costlier value is never retained. */
  maxCost: number;

  /** The most entries it retains, whatever their cost. */
  maxEntries: number;
}
